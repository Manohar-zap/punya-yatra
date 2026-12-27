import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  buildRateLimitKey,
  checkDistributedRateLimit,
  rateLimitHeaders,
} from "@/lib/rateLimit";

export async function GET(req: NextRequest) {
  let userId: string | null = null;
  try {
    userId = (await auth()).userId;
  } catch {
    userId = null;
  }

  // Distinct limits for signed-in vs anonymous callers
  const { key: rlKey, authenticated } = buildRateLimitKey("geocode", userId, req);
  const rl = await checkDistributedRateLimit(
    rlKey,
    authenticated ? 45 : 20,
    60_000
  );

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment.", results: [] },
      {
        status: 429,
        headers: {
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
          ...rateLimitHeaders(rl),
        },
      }
    );
  }

  const rawQ = req.nextUrl.searchParams.get("q") ?? "";
  // Strip control characters and clamp length
  const q = rawQ.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (q.length < 2 || q.length > 120) {
    return NextResponse.json({ results: [] }, { status: q.length > 120 ? 400 : 200 });
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", q);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "5");
    url.searchParams.set("addressdetails", "1");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "PunyaYatra-PilgrimageTracker/1.0 (https://punya-yatra-alpha.vercel.app)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Geocoding service temporarily unavailable", results: [] },
        { status: 502 }
      );
    }

    const data = (await res.json()) as Array<{
      display_name?: string;
      lat?: string;
      lon?: string;
      type?: string;
    }>;

    const results = (Array.isArray(data) ? data : [])
      .map((item) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        if (
          typeof item.display_name !== "string" ||
          !Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          lat < -90 ||
          lat > 90 ||
          lng < -180 ||
          lng > 180
        ) {
          return null;
        }
        return {
          label: item.display_name.slice(0, 180),
          lat,
          lng,
          type: typeof item.type === "string" ? item.type.slice(0, 40) : "place",
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return NextResponse.json(
      { results },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to resolve location", results: [] },
      { status: 502 }
    );
  }
}
