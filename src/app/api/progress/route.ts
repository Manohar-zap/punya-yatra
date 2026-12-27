import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import {
  buildRateLimitKey,
  checkDistributedRateLimit,
  rateLimitHeaders,
} from "@/lib/rateLimit";
import {
  applyProgressVisitUpdates,
  MAX_METADATA_BYTES,
  stripControlChars,
} from "@/lib/checkinValidation";
import { withUserLock } from "@/lib/userLock";
import {
  buildStoredPayload,
  expandStoredVisits,
  VALID_SITE_IDS,
  type StoredYatraV2,
} from "@/lib/compactProgress";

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
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const stored = (user.privateMetadata?.yatra ?? {}) as StoredYatraV2;

    return NextResponse.json(
      {
        visits: expandStoredVisits(stored),
        pilgrimName: typeof stored.n === "string" ? stored.n : "",
        selectedTheme:
          typeof stored.t === "string" && VALID_THEMES.has(stored.t)
            ? stored.t
            : undefined,
        hideFromLeaderboard: stored.h === 1,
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

// PUT /api/progress updates preferences (name, theme), notes on ANY saved visit,
// AND lets users log/edit unverified (Silver) past visits with editable dates.
// Gold (verifiedByGps: true) check-ins MUST pass server-side location validation via POST /api/checkin
// and their timestamp and verification status can NEVER be modified here.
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
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      const stored = (user.privateMetadata?.yatra ?? {}) as StoredYatraV2;
      let visits = expandStoredVisits(stored);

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
          : stored.n;
      const selectedTheme =
        typeof body.selectedTheme === "string" && VALID_THEMES.has(body.selectedTheme)
          ? body.selectedTheme
          : stored.t;
      const hideFromLeaderboard =
        typeof body.hideFromLeaderboard === "boolean"
          ? body.hideFromLeaderboard
          : stored.h === 1;

      const payload = buildStoredPayload({
        visits,
        pilgrimName,
        selectedTheme,
        hideFromLeaderboard,
      });

      if (Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_METADATA_BYTES) {
        return NextResponse.json(
          {
            error:
              "Your reflections exceeded cloud storage capacity. Please shorten a few notes.",
          },
          { status: 413, headers: NO_STORE_HEADERS }
        );
      }

      await client.users.updateUserMetadata(userId, {
        privateMetadata: { yatra: payload },
      });

      return NextResponse.json(
        { ok: true, savedCount: Object.keys(visits).length },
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
