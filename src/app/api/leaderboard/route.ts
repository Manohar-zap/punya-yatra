import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import {
  buildRateLimitKey,
  checkDistributedRateLimit,
  rateLimitHeaders,
} from "@/lib/rateLimit";
import {
  expandStoredVisits,
  type StoredYatraV2,
} from "@/lib/compactProgress";
import {
  buildLeaderboardPage,
  type InternalRankedRow,
} from "@/lib/leaderboard";
import { queryLeaderboardFromDb } from "@/lib/pilgrimStore";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

const CLERK_PAGE_SIZE = 100;
const MAX_CLERK_SCAN = 1000;
const CACHE_TTL_MS = 60_000;

let memoryCache: {
  rows: InternalRankedRow[];
  scannedUsers: number;
  truncated: boolean;
  updatedAt: string;
  expiresAt: number;
} | null = null;

async function fetchClerkFallbackRows(): Promise<{
  rows: InternalRankedRow[];
  scannedUsers: number;
  truncated: boolean;
  updatedAt: string;
  cached: boolean;
}> {
  const now = Date.now();
  if (memoryCache && memoryCache.expiresAt > now) {
    return { ...memoryCache, cached: true };
  }

  const client = await clerkClient();
  const rows: InternalRankedRow[] = [];
  let offset = 0;
  let scannedUsers = 0;
  let truncated = false;

  while (offset < MAX_CLERK_SCAN) {
    const { data: users } = await client.users.getUserList({
      limit: CLERK_PAGE_SIZE,
      offset,
    });
    if (!users.length) break;

    scannedUsers += users.length;
    for (const u of users) {
      const stored = (u.privateMetadata?.yatra ?? {}) as StoredYatraV2;
      const visits = expandStoredVisits(stored);
      const verifiedSites = Object.values(visits).filter(
        (v) => v?.verifiedByGps === true
      ).length;
      const badgesEarned = PILGRIMAGE_GROUPS.filter((g) =>
        g.sites.every((s) => visits[s.id]?.verifiedByGps === true)
      ).length;
      const safeName =
        (typeof stored.n === "string" && stored.n.trim()) ||
        u.firstName ||
        "Devoted Yatri";

      rows.push({
        uid: u.id,
        name: safeName.slice(0, 32),
        avatar: u.imageUrl || null,
        verifiedSites,
        badgesEarned,
        theme: typeof stored.t === "string" ? stored.t : "all",
        hidden: stored.h === 1,
      });
    }

    if (users.length < CLERK_PAGE_SIZE) break;
    offset += CLERK_PAGE_SIZE;
    if (offset >= MAX_CLERK_SCAN) truncated = true;
  }

  const updatedAt = new Date().toISOString();
  memoryCache = {
    rows,
    scannedUsers,
    truncated,
    updatedAt,
    expiresAt: now + CACHE_TTL_MS,
  };
  return { rows, scannedUsers, truncated, updatedAt, cached: false };
}

export async function GET(req: NextRequest) {
  try {
    const { userId: currentUserId } = await auth();
    const { key: rlKey, authenticated } = buildRateLimitKey(
      "leaderboard",
      currentUserId,
      req
    );
    const rl = await checkDistributedRateLimit(
      rlKey,
      authenticated ? 40 : 15,
      60_000
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment.", leaderboard: [] },
        {
          status: 429,
          headers: { ...NO_STORE_HEADERS, ...rateLimitHeaders(rl) },
        }
      );
    }

    const sp = req.nextUrl.searchParams;
    const page = Number.parseInt(sp.get("page") ?? "1", 10) || 1;
    const pageSize = Number.parseInt(sp.get("pageSize") ?? "25", 10) || 25;

    // Prefer unlimited, indexed Neon Postgres leaderboard when populated
    const dbResult = await queryLeaderboardFromDb({
      currentUserId,
      page,
      pageSize,
    });
    if (dbResult) {
      return NextResponse.json(
        {
          leaderboard: dbResult.leaderboard,
          totalPilgrims: dbResult.totalPilgrims,
          page: dbResult.page,
          pageSize: dbResult.pageSize,
          totalPages: dbResult.totalPages,
          hasMore: dbResult.hasMore,
          currentUserEntry: dbResult.currentUserEntry,
          scannedAccounts: dbResult.totalAccounts,
          truncated: false,
          backend: "neon",
          scopeNote: `Live Postgres ranking across ${dbResult.totalAccounts} migrated account${
            dbResult.totalAccounts === 1 ? "" : "s"
          } (Gold location-verified checks only). Opted-out profiles are excluded.`,
          updatedAt: new Date().toISOString(),
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    const snapshot = await fetchClerkFallbackRows();
    const result = buildLeaderboardPage({
      rows: snapshot.rows,
      currentUserId,
      page,
      pageSize,
    });

    return NextResponse.json(
      {
        ...result,
        scannedAccounts: snapshot.scannedUsers,
        truncated: snapshot.truncated,
        cached: snapshot.cached,
        backend: "clerk",
        scopeNote: snapshot.truncated
          ? `Paginated ranking across the first ${snapshot.scannedUsers} active accounts (Gold location-verified checks only).`
          : `Paginated ranking across ${snapshot.scannedUsers} registered account${
              snapshot.scannedUsers === 1 ? "" : "s"
            } (Gold location-verified checks only). Opted-out profiles are excluded.`,
        updatedAt: snapshot.updatedAt,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load leaderboard right now.", leaderboard: [] },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
