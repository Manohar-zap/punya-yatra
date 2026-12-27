import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ALL_SITES } from "@/data/pilgrimages";
import {
  buildRateLimitKey,
  checkDistributedRateLimit,
  rateLimitHeaders,
} from "@/lib/rateLimit";
import { validateCheckinRequest } from "@/lib/checkinValidation";
import { withUserLock } from "@/lib/userLock";
import { loadPilgrimData, savePilgrimData } from "@/lib/pilgrimStore";

const SITE_MAP = new Map(ALL_SITES.map((s) => [s.id, s]));

// Per-instance in-flight guard against simultaneous double-submit replay clicks;
// cross-instance locking is enforced by Upstash Redis via withUserLock().
const inFlightCheckins = new Set<string>();

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private",
  "X-Content-Type-Options": "nosniff",
};

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const { key: rlKey } = buildRateLimitKey("checkin-post", userId, req);
  const rl = await checkDistributedRateLimit(rlKey, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many check-in attempts. Please wait a moment." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          ...rateLimitHeaders(rl),
        },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const rawSiteId =
    rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
      ? typeof (rawBody as Record<string, unknown>).siteId === "string"
        ? ((rawBody as Record<string, unknown>).siteId as string).trim()
        : ""
      : "";
  const lockKey = rawSiteId ? `${userId}:${rawSiteId}` : null;

  if (lockKey && inFlightCheckins.has(lockKey)) {
    return NextResponse.json(
      {
        ok: false,
        duplicate: true,
        error: "A check-in for this shrine is already being processed.",
      },
      { status: 409, headers: NO_STORE_HEADERS }
    );
  }

  if (lockKey) inFlightCheckins.add(lockKey);

  try {
    return await withUserLock(userId, async () => {
      const existing = await loadPilgrimData(userId);
      const visits = { ...existing.visits };

      const validation = validateCheckinRequest(rawBody, SITE_MAP, visits);
      if (!validation.ok) {
        return NextResponse.json(validation.body, {
          status: validation.status,
          headers: NO_STORE_HEADERS,
        });
      }

      // Raw coordinates are discarded immediately after validation (never stored or logged).
      visits[validation.site.id] = {
        ...(visits[validation.site.id] ?? {}),
        visitedAt: validation.visitedAt,
        verifiedByGps: true,
      };

      const saved = await savePilgrimData(userId, {
        visits,
        pilgrimName: existing.pilgrimName,
        selectedTheme: existing.selectedTheme,
        hideFromLeaderboard: existing.hideFromLeaderboard,
        avatarUrl: existing.avatarUrl,
      });

      if (!saved.ok) {
        return NextResponse.json(
          {
            error: saved.tooLargeForClerk
              ? "Cloud reflection storage is full. Please shorten a few reflection notes."
              : "Unable to complete location check-in right now.",
          },
          { status: saved.tooLargeForClerk ? 413 : 500, headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        {
          ok: true,
          verified: true,
          verificationMethod: validation.verificationMethod,
          directZone: validation.directZone,
          distanceKm: validation.distanceKm,
          accuracy: validation.accuracyM,
          visitedAt: validation.visitedAt,
          verifiedByGps: true,
          storageBackend: saved.backend,
        },
        { headers: NO_STORE_HEADERS }
      );
    });
  } catch (err) {
    if (err instanceof Error && err.message === "LOCK_TIMEOUT") {
      return NextResponse.json(
        { error: "Another check-in update is in progress. Please retry in a moment." },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete location check-in right now." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  } finally {
    if (lockKey) inFlightCheckins.delete(lockKey);
  }
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const { key: delKey } = buildRateLimitKey("checkin-del", userId, req);
  const rl = await checkDistributedRateLimit(delKey, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many removal requests. Please wait a moment." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          ...rateLimitHeaders(rl),
        },
      }
    );
  }

  const siteId = (req.nextUrl.searchParams.get("siteId") ?? "").trim();
  if (!SITE_MAP.has(siteId)) {
    return NextResponse.json(
      { error: "Unknown sacred site." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    return await withUserLock(userId, async () => {
      const existing = await loadPilgrimData(userId);
      const visits = { ...existing.visits };
      delete visits[siteId];

      const saved = await savePilgrimData(userId, {
        visits,
        pilgrimName: existing.pilgrimName,
        selectedTheme: existing.selectedTheme,
        hideFromLeaderboard: existing.hideFromLeaderboard,
        avatarUrl: existing.avatarUrl,
      });

      if (!saved.ok) {
        return NextResponse.json(
          { error: "Unable to remove check-in." },
          { status: 500, headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        { ok: true, removed: siteId, storageBackend: saved.backend },
        { headers: NO_STORE_HEADERS }
      );
    });
  } catch (err) {
    if (err instanceof Error && err.message === "LOCK_TIMEOUT") {
      return NextResponse.json(
        { error: "Another check-in update is in progress. Please retry in a moment." },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to remove check-in." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
