import { NextRequest, NextResponse } from "next/server";

// Lightweight per-instance rate limiter (30 requests / 60s per client IP)
const rateMap = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQ = 30;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  // Prevent unbounded growth
  if (rateMap.size > 1000) {
    for (const [k, v] of rateMap) {
      if (v.resetAt < now) rateMap.delete(k);
    }
  }
  const entry = rateMap.get(ip);
  if (!entry || entry.resetAt < now) {
    rateMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_REQ) return false;
  entry.count += 1;
  return true;
}

export async function GET(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment.", results: [] },
      { status: 429 }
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
