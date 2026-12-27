import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { ALL_SITES } from "@/data/pilgrimages";
import { haversineKm } from "@/lib/geo";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  buildStoredPayload,
  expandStoredVisits,
  type StoredYatraV2,
} from "@/lib/compactProgress";

const SITE_MAP = new Map(ALL_SITES.map((s) => [s.id, s]));

// Strict anti-spoofing geofence radii
const DIRECT_RADIUS_KM = 3;
const MAX_CHECKIN_RADIUS_KM = 10;
const MAX_ACCEPTABLE_ACCURACY_M = 5000;
const MAX_METADATA_BYTES = 7800;

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const rl = checkRateLimit(`checkin:${userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many check-in attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const siteId = typeof body.siteId === "string" ? body.siteId : "";
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const accuracy =
      typeof body.accuracy === "number" && Number.isFinite(body.accuracy)
        ? body.accuracy
        : null;

    const site = SITE_MAP.get(siteId);
    if (!site) {
      return NextResponse.json({ error: "Unknown sacred site." }, { status: 400 });
    }

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return NextResponse.json(
        { error: "Invalid live GPS coordinates." },
        { status: 400 }
      );
    }

    if (accuracy !== null && accuracy > MAX_ACCEPTABLE_ACCURACY_M) {
      return NextResponse.json(
        {
          error:
            "GPS accuracy is too low right now. Move outdoors or enable high-accuracy location and try again.",
          accuracy,
        },
        { status: 422 }
      );
    }

    const distanceKm = haversineKm(lat, lng, site.lat, site.lng);

    if (distanceKm > MAX_CHECKIN_RADIUS_KM) {
      return NextResponse.json(
        {
          verified: false,
          distanceKm: Number(distanceKm.toFixed(2)),
          maxRadiusKm: MAX_CHECKIN_RADIUS_KM,
          error: `You are ${distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km away from ${site.name}. You must be within ${MAX_CHECKIN_RADIUS_KM} km to verify this check-in.`,
        },
        { status: 403 }
      );
    }

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const stored = (user.privateMetadata?.yatra ?? {}) as StoredYatraV2;
    const visits = expandStoredVisits(stored);
    const nowIso = new Date().toISOString();

    visits[siteId] = {
      ...(visits[siteId] ?? {}),
      visitedAt: nowIso,
      verifiedByGps: true,
    };

    const payload = buildStoredPayload({
      visits,
      pilgrimName: stored.n,
      selectedTheme: stored.t,
    });

    if (Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_METADATA_BYTES) {
      return NextResponse.json(
        {
          error:
            "Cloud reflection storage is full. Please shorten a few reflection notes.",
        },
        { status: 413 }
      );
    }

    await client.users.updateUserMetadata(userId, {
      privateMetadata: { yatra: payload },
    });

    return NextResponse.json(
      {
        ok: true,
        verified: true,
        directZone: distanceKm <= DIRECT_RADIUS_KM,
        distanceKm: Number(distanceKm.toFixed(2)),
        visitedAt: nowIso,
        verifiedByGps: true,
      },
      {
        headers: {
          "Cache-Control": "no-store, private",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to verify check-in right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const siteId = req.nextUrl.searchParams.get("siteId") ?? "";
  if (!SITE_MAP.has(siteId)) {
    return NextResponse.json({ error: "Unknown sacred site." }, { status: 400 });
  }

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const stored = (user.privateMetadata?.yatra ?? {}) as StoredYatraV2;
    const visits = expandStoredVisits(stored);
    delete visits[siteId];

    const payload = buildStoredPayload({
      visits,
      pilgrimName: stored.n,
      selectedTheme: stored.t,
    });

    await client.users.updateUserMetadata(userId, {
      privateMetadata: { yatra: payload },
    });

    return NextResponse.json(
      { ok: true, removed: siteId },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to remove check-in." },
      { status: 500 }
    );
  }
}
