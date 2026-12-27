import { clerkClient } from "@clerk/nextjs/server";
import { PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import { MAX_METADATA_BYTES } from "@/lib/checkinValidation";
import {
  buildStoredPayload,
  expandStoredVisits,
  type StoredYatraV2,
} from "@/lib/compactProgress";
import { ensureSchema, getDb } from "@/lib/db";
import type { LeaderboardEntry } from "@/lib/leaderboard";
import type { VisitRecord } from "@/types/pilgrimage";

export interface PilgrimData {
  visits: Record<string, VisitRecord>;
  pilgrimName: string;
  selectedTheme?: string;
  hideFromLeaderboard: boolean;
  avatarUrl: string | null;
  backend: "neon" | "clerk";
}

export function computeGoldCounts(visits: Record<string, VisitRecord>): {
  verifiedSitesCount: number;
  badgesEarnedCount: number;
} {
  const verifiedSitesCount = Object.values(visits).filter(
    (v) => v?.verifiedByGps === true
  ).length;
  const badgesEarnedCount = PILGRIMAGE_GROUPS.filter((g) =>
    g.sites.every((s) => visits[s.id]?.verifiedByGps === true)
  ).length;
  return { verifiedSitesCount, badgesEarnedCount };
}

async function readClerkSnapshot(userId: string): Promise<{
  visits: Record<string, VisitRecord>;
  pilgrimName: string;
  selectedTheme?: string;
  hideFromLeaderboard: boolean;
  avatarUrl: string | null;
  firstName: string | null;
}> {
  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const stored = (user.privateMetadata?.yatra ?? {}) as StoredYatraV2;
  return {
    visits: expandStoredVisits(stored),
    pilgrimName: typeof stored.n === "string" ? stored.n : "",
    selectedTheme: typeof stored.t === "string" ? stored.t : undefined,
    hideFromLeaderboard: stored.h === 1,
    avatarUrl: user.imageUrl || null,
    firstName: user.firstName || null,
  };
}

async function mirrorToClerkBestEffort(
  userId: string,
  data: {
    visits: Record<string, VisitRecord>;
    pilgrimName: string;
    selectedTheme?: string;
    hideFromLeaderboard: boolean;
  }
): Promise<boolean> {
  const payload = buildStoredPayload({
    visits: data.visits,
    pilgrimName: data.pilgrimName,
    selectedTheme: data.selectedTheme,
    hideFromLeaderboard: data.hideFromLeaderboard,
  });
  if (Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_METADATA_BYTES) {
    return false; // Neon remains authoritative with zero size cap
  }
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      privateMetadata: { yatra: payload },
    });
    return true;
  } catch {
    return false;
  }
}

async function persistToNeon(
  userId: string,
  data: {
    visits: Record<string, VisitRecord>;
    pilgrimName: string;
    selectedTheme?: string;
    hideFromLeaderboard: boolean;
    avatarUrl: string | null;
    migratedFromClerk?: boolean;
  }
): Promise<boolean> {
  const sql = getDb();
  if (!sql) return false;
  const ready = await ensureSchema();
  if (!ready) return false;

  const { verifiedSitesCount, badgesEarnedCount } = computeGoldCounts(data.visits);
  const safeName = (data.pilgrimName || "").slice(0, 32);
  const safeTheme = data.selectedTheme || "all";

  await sql`
    INSERT INTO pilgrim_profiles (
      user_id, pilgrim_name, avatar_url, selected_theme, hide_from_leaderboard,
      verified_sites_count, badges_earned_count, migrated_from_clerk, updated_at
    ) VALUES (
      ${userId}, ${safeName}, ${data.avatarUrl}, ${safeTheme}, ${data.hideFromLeaderboard},
      ${verifiedSitesCount}, ${badgesEarnedCount}, ${Boolean(data.migratedFromClerk)}, NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      pilgrim_name = EXCLUDED.pilgrim_name,
      avatar_url = COALESCE(EXCLUDED.avatar_url, pilgrim_profiles.avatar_url),
      selected_theme = EXCLUDED.selected_theme,
      hide_from_leaderboard = EXCLUDED.hide_from_leaderboard,
      verified_sites_count = EXCLUDED.verified_sites_count,
      badges_earned_count = EXCLUDED.badges_earned_count,
      migrated_from_clerk = pilgrim_profiles.migrated_from_clerk OR EXCLUDED.migrated_from_clerk,
      updated_at = NOW()
  `;

  // Sync visit rows: remove deleted sites, upsert current set
  const entries = Object.entries(data.visits);
  const currentIds = entries.map(([siteId]) => siteId);

  if (currentIds.length === 0) {
    await sql`DELETE FROM pilgrim_visits WHERE user_id = ${userId}`;
  } else {
    await sql`
      DELETE FROM pilgrim_visits
      WHERE user_id = ${userId} AND NOT (site_id = ANY(${currentIds}::text[]))
    `;
    for (const [siteId, visit] of entries) {
      const safeDate = Number.isNaN(Date.parse(visit.visitedAt))
        ? new Date().toISOString()
        : visit.visitedAt;
      const safeNote =
        typeof visit.note === "string" && visit.note.length > 0
          ? visit.note.slice(0, 500)
          : null;
      await sql`
        INSERT INTO pilgrim_visits (user_id, site_id, visited_at, verified_by_gps, note, updated_at)
        VALUES (${userId}, ${siteId}, ${safeDate}::timestamptz, ${Boolean(visit.verifiedByGps)}, ${safeNote}, NOW())
        ON CONFLICT (user_id, site_id) DO UPDATE SET
          visited_at = CASE
            WHEN pilgrim_visits.verified_by_gps = TRUE THEN pilgrim_visits.visited_at
            ELSE EXCLUDED.visited_at
          END,
          verified_by_gps = pilgrim_visits.verified_by_gps OR EXCLUDED.verified_by_gps,
          note = EXCLUDED.note,
          updated_at = NOW()
      `;
    }
  }

  return true;
}

/**
 * Loads pilgrim data from Neon Postgres. On first access for an existing user,
 * transparently migrates their Clerk privateMetadata into Neon with zero data loss.
 * Falls back cleanly to Clerk if DATABASE_URL is absent or unreachable.
 */
export async function loadPilgrimData(userId: string): Promise<PilgrimData> {
  const sql = getDb();
  if (sql && (await ensureSchema())) {
    try {
      const profiles = (await sql`
        SELECT pilgrim_name, avatar_url, selected_theme, hide_from_leaderboard
        FROM pilgrim_profiles
        WHERE user_id = ${userId}
        LIMIT 1
      `) as Array<{
        pilgrim_name: string;
        avatar_url: string | null;
        selected_theme: string;
        hide_from_leaderboard: boolean;
      }>;

      if (profiles.length > 0) {
        const rows = (await sql`
          SELECT site_id, visited_at, verified_by_gps, note
          FROM pilgrim_visits
          WHERE user_id = ${userId}
        `) as Array<{
          site_id: string;
          visited_at: string | Date;
          verified_by_gps: boolean;
          note: string | null;
        }>;

        const visits: Record<string, VisitRecord> = {};
        for (const r of rows) {
          visits[r.site_id] = {
            visitedAt:
              r.visited_at instanceof Date
                ? r.visited_at.toISOString()
                : String(r.visited_at),
            verifiedByGps: Boolean(r.verified_by_gps),
            ...(r.note ? { note: r.note } : {}),
          };
        }

        const p = profiles[0];
        return {
          visits,
          pilgrimName: p.pilgrim_name || "",
          selectedTheme: p.selected_theme || undefined,
          hideFromLeaderboard: Boolean(p.hide_from_leaderboard),
          avatarUrl: p.avatar_url || null,
          backend: "neon",
        };
      }

      // First visit after Neon upgrade: migrate existing Clerk metadata once
      const clerkSnap = await readClerkSnapshot(userId);
      const displayName = clerkSnap.pilgrimName || clerkSnap.firstName || "";
      await persistToNeon(userId, {
        visits: clerkSnap.visits,
        pilgrimName: displayName,
        selectedTheme: clerkSnap.selectedTheme,
        hideFromLeaderboard: clerkSnap.hideFromLeaderboard,
        avatarUrl: clerkSnap.avatarUrl,
        migratedFromClerk: true,
      });
      return {
        visits: clerkSnap.visits,
        pilgrimName: displayName,
        selectedTheme: clerkSnap.selectedTheme,
        hideFromLeaderboard: clerkSnap.hideFromLeaderboard,
        avatarUrl: clerkSnap.avatarUrl,
        backend: "neon",
      };
    } catch {
      // Safe fallback to Clerk metadata if Neon is momentarily unreachable
    }
  }

  const snap = await readClerkSnapshot(userId);
  return {
    visits: snap.visits,
    pilgrimName: snap.pilgrimName,
    selectedTheme: snap.selectedTheme,
    hideFromLeaderboard: snap.hideFromLeaderboard,
    avatarUrl: snap.avatarUrl,
    backend: "clerk",
  };
}

/**
 * Saves pilgrim profile + visits to Neon Postgres (primary, unlimited storage)
 * and best-effort mirrors compact payload to Clerk metadata when within 7.5 KB.
 */
export async function savePilgrimData(
  userId: string,
  data: {
    visits: Record<string, VisitRecord>;
    pilgrimName: string;
    selectedTheme?: string;
    hideFromLeaderboard: boolean;
    avatarUrl?: string | null;
  }
): Promise<{ ok: boolean; backend: "neon" | "clerk"; tooLargeForClerk?: boolean }> {
  let neonOk = false;
  try {
    neonOk = await persistToNeon(userId, {
      ...data,
      avatarUrl: data.avatarUrl ?? null,
    });
  } catch {
    neonOk = false;
  }

  if (neonOk) {
    // Best-effort backup mirror to Clerk metadata (never fails if notes exceed 7.5 KB!)
    await mirrorToClerkBestEffort(userId, data);
    return { ok: true, backend: "neon" };
  }

  // Fallback: Clerk is primary when Neon is unset/unreachable
  const clerkOk = await mirrorToClerkBestEffort(userId, data);
  return {
    ok: clerkOk,
    backend: "clerk",
    tooLargeForClerk: !clerkOk,
  };
}

/**
 * Fast, unlimited SQL leaderboard query using the partial covering index.
 * Returns null if Neon is unconfigured, unreachable, or has zero profiles yet
 * so the API route can fall back seamlessly to Clerk pagination.
 */
export async function queryLeaderboardFromDb(params: {
  currentUserId: string | null;
  page: number;
  pageSize: number;
}): Promise<{
  leaderboard: LeaderboardEntry[];
  totalPilgrims: number;
  totalAccounts: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  currentUserEntry: LeaderboardEntry | null;
} | null> {
  const sql = getDb();
  if (!sql) return null;
  if (!(await ensureSchema())) return null;

  try {
    const counts = (await sql`
      SELECT
        COUNT(*)::int AS total_accounts,
        COUNT(*) FILTER (WHERE hide_from_leaderboard = FALSE AND verified_sites_count > 0)::int AS visible_count
      FROM pilgrim_profiles
    `) as Array<{ total_accounts: number; visible_count: number }>;

    const totalAccounts = counts[0]?.total_accounts ?? 0;
    const totalPilgrims = counts[0]?.visible_count ?? 0;
    if (totalAccounts === 0) return null;

    const safePageSize = Math.max(1, Math.min(50, Math.round(params.pageSize || 25)));
    const totalPages = Math.max(1, Math.ceil(totalPilgrims / safePageSize));
    const safePage = Math.max(1, Math.min(totalPages, Math.round(params.page || 1)));
    const offset = (safePage - 1) * safePageSize;

    const rows = (await sql`
      SELECT
        user_id,
        pilgrim_name,
        avatar_url,
        verified_sites_count,
        badges_earned_count,
        selected_theme
      FROM pilgrim_profiles
      WHERE hide_from_leaderboard = FALSE AND verified_sites_count > 0
      ORDER BY
        badges_earned_count DESC,
        verified_sites_count DESC,
        pilgrim_name ASC,
        user_id ASC
      LIMIT ${safePageSize} OFFSET ${offset}
    `) as Array<{
      user_id: string;
      pilgrim_name: string;
      avatar_url: string | null;
      verified_sites_count: number;
      badges_earned_count: number;
      selected_theme: string;
    }>;

    const leaderboard: LeaderboardEntry[] = rows.map((r, i) => ({
      rank: offset + i + 1,
      name: (r.pilgrim_name || "Devoted Yatri").slice(0, 32),
      avatar: r.avatar_url || null,
      verifiedSites: Number(r.verified_sites_count) || 0,
      badgesEarned: Number(r.badges_earned_count) || 0,
      theme: r.selected_theme || "all",
      isCurrentUser: Boolean(params.currentUserId && r.user_id === params.currentUserId),
    }));

    let currentUserEntry: LeaderboardEntry | null = null;
    if (params.currentUserId) {
      const meRows = (await sql`
        WITH ranked AS (
          SELECT
            user_id,
            pilgrim_name,
            avatar_url,
            verified_sites_count,
            badges_earned_count,
            selected_theme,
            ROW_NUMBER() OVER (
              ORDER BY
                badges_earned_count DESC,
                verified_sites_count DESC,
                pilgrim_name ASC,
                user_id ASC
            )::int AS rank
          FROM pilgrim_profiles
          WHERE hide_from_leaderboard = FALSE AND verified_sites_count > 0
        )
        SELECT * FROM ranked WHERE user_id = ${params.currentUserId}
        LIMIT 1
      `) as Array<{
        user_id: string;
        pilgrim_name: string;
        avatar_url: string | null;
        verified_sites_count: number;
        badges_earned_count: number;
        selected_theme: string;
        rank: number;
      }>;

      if (meRows.length > 0) {
        const m = meRows[0];
        currentUserEntry = {
          rank: m.rank,
          name: (m.pilgrim_name || "Devoted Yatri").slice(0, 32),
          avatar: m.avatar_url || null,
          verifiedSites: Number(m.verified_sites_count) || 0,
          badgesEarned: Number(m.badges_earned_count) || 0,
          theme: m.selected_theme || "all",
          isCurrentUser: true,
        };
      }
    }

    return {
      leaderboard,
      totalPilgrims,
      totalAccounts,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
      hasMore: safePage < totalPages,
      currentUserEntry,
    };
  } catch {
    return null;
  }
}
