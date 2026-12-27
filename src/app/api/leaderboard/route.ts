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

export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar: string | null;
  verifiedSites: number;
  badgesEarned: number;
  theme: string;
  isCurrentUser: boolean;
}

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(req: NextRequest) {
  try {
    const { userId: currentUserId } = await auth();
    // Stricter limit for unauthenticated callers to protect Clerk API quota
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

    const client = await clerkClient();

    // Fetch up to 100 users from Clerk (never expose emails, IDs, notes, or private metadata!)
    const { data: users } = await client.users.getUserList({
      limit: 100,
    });

    const scored = users
      .map((u) => {
        const stored = (u.privateMetadata?.yatra ?? {}) as StoredYatraV2;
        const isCurrentUser = Boolean(currentUserId && u.id === currentUserId);
        // Honor user leaderboard visibility opt-out (never expose opted-out users publicly)
        if (stored.h === 1 && !isCurrentUser) return null;

        const visits = expandStoredVisits(stored);
        // Anti-fake integrity: leaderboard ranks STRICTLY by live GPS-verified (Gold) check-ins only!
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

        return {
          name: safeName.slice(0, 32),
          avatar: u.imageUrl || null,
          verifiedSites,
          badgesEarned,
          theme: typeof stored.t === "string" ? stored.t : "all",
          isCurrentUser,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .filter((entry) => entry.verifiedSites > 0 || entry.isCurrentUser)
      .sort((a, b) => {
        if (b.badgesEarned !== a.badgesEarned) return b.badgesEarned - a.badgesEarned;
        if (b.verifiedSites !== a.verifiedSites) return b.verifiedSites - a.verifiedSites;
        return a.name.localeCompare(b.name);
      });

    const leaderboard: LeaderboardEntry[] = scored.slice(0, 50).map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));

    return NextResponse.json(
      {
        leaderboard,
        totalPilgrims: scored.length,
        scopeNote:
          "Ranked across up to 100 active accounts by Gold (location-verified) seals and check-ins. Opted-out profiles are excluded.",
        updatedAt: new Date().toISOString(),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load leaderboard right now.", leaderboard: [] },
      { status: 500 }
    );
  }
}
