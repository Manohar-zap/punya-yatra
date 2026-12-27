import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  buildRateLimitKey,
  checkDistributedRateLimit,
  rateLimitHeaders,
} from "@/lib/rateLimit";
import {
  applyProgressVisitUpdates,
  stripControlChars,
} from "@/lib/checkinValidation";
import { withUserLock } from "@/lib/userLock";
import { VALID_SITE_IDS } from "@/lib/compactProgress";
import { loadPilgrimData, savePilgrimData } from "@/lib/pilgrimStore";

const VALID_THEMES = new Set([
  "all",
  "shiva",
  "shakti",
  "vishnu",
  "brahma",
  "ganesha",
  "murugan",
  "ayyappa",
  "rivers",
  "navagraha",
]);

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const { key: getKey } = buildRateLimitKey("progress-get", userId, req);
  const rl = await checkDistributedRateLimit(getKey, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      {
        status: 429,
        headers: { ...NO_STORE_HEADERS, ...rateLimitHeaders(rl) },
      }
    );
  }

  try {
    const data = await loadPilgrimData(userId);
    return NextResponse.json(
      {
        visits: data.visits,
        pilgrimName: data.pilgrimName,
        selectedTheme:
          typeof data.selectedTheme === "string" && VALID_THEMES.has(data.selectedTheme)
            ? data.selectedTheme
            : undefined,
        hideFromLeaderboard: data.hideFromLeaderboard,
        storageBackend: data.backend,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved progress" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

// PUT /api/progress updates preferences (name, theme, leaderboard visibility),
// notes on ANY saved visit, and lets users log/edit unverified (Silver) past visits.
// Gold (verifiedByGps: true) check-ins MUST pass server-side location validation via
// POST /api/checkin and their timestamp and verification status can NEVER be modified here.
export async function PUT(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const { key: putKey } = buildRateLimitKey("progress-put", userId, req);
  const rl = await checkDistributedRateLimit(putKey, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many updates. Please wait a moment." },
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

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    return await withUserLock(userId, async () => {
      const body = rawBody as Record<string, unknown>;
      const existing = await loadPilgrimData(userId);
      let visits = existing.visits;

      if (body.visits !== undefined) {
        const updated = applyProgressVisitUpdates(
          visits,
          body.visits,
          VALID_SITE_IDS
        );
        if (!updated.ok) {
          return NextResponse.json(
            { error: updated.error },
            { status: updated.status, headers: NO_STORE_HEADERS }
          );
        }
        visits = updated.visits;
      }

      const pilgrimName =
        typeof body.pilgrimName === "string"
          ? stripControlChars(body.pilgrimName).slice(0, 32)
          : existing.pilgrimName;
      const selectedTheme =
        typeof body.selectedTheme === "string" && VALID_THEMES.has(body.selectedTheme)
          ? body.selectedTheme
          : existing.selectedTheme;
      const hideFromLeaderboard =
        typeof body.hideFromLeaderboard === "boolean"
          ? body.hideFromLeaderboard
          : existing.hideFromLeaderboard;

      const saved = await savePilgrimData(userId, {
        visits,
        pilgrimName,
        selectedTheme,
        hideFromLeaderboard,
        avatarUrl: existing.avatarUrl,
      });

      if (!saved.ok) {
        return NextResponse.json(
          {
            error: saved.tooLargeForClerk
              ? "Your reflections exceeded fallback storage capacity. Please shorten a few notes."
              : "Unable to save preferences right now.",
          },
          { status: saved.tooLargeForClerk ? 413 : 500, headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        {
          ok: true,
          savedCount: Object.keys(visits).length,
          storageBackend: saved.backend,
        },
        { headers: NO_STORE_HEADERS }
      );
    });
  } catch (err) {
    if (err instanceof Error && err.message === "LOCK_TIMEOUT") {
      return NextResponse.json(
        { error: "Another progress update is in progress. Please retry in a moment." },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to save preferences" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
