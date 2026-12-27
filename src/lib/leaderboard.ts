export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar: string | null;
  verifiedSites: number;
  badgesEarned: number;
  theme: string;
  isCurrentUser: boolean;
}

export interface InternalRankedRow {
  uid: string;
  name: string;
  avatar: string | null;
  verifiedSites: number;
  badgesEarned: number;
  theme: string;
  hidden: boolean;
}

/**
 * Pure pagination, opt-out privacy filter, and deterministic ranking helper.
 */
export function buildLeaderboardPage(params: {
  rows: InternalRankedRow[];
  currentUserId: string | null;
  page: number;
  pageSize: number;
}): {
  leaderboard: LeaderboardEntry[];
  totalPilgrims: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  currentUserEntry: LeaderboardEntry | null;
} {
  const safePageSize = Math.max(1, Math.min(50, Math.round(params.pageSize || 25)));
  const visible = params.rows
    .filter((r) => {
      const isMe = Boolean(params.currentUserId && r.uid === params.currentUserId);
      if (r.hidden && !isMe) return false;
      return r.verifiedSites > 0 || isMe;
    })
    .sort((a, b) => {
      if (b.badgesEarned !== a.badgesEarned) return b.badgesEarned - a.badgesEarned;
      if (b.verifiedSites !== a.verifiedSites) return b.verifiedSites - a.verifiedSites;
      const byName = a.name.localeCompare(b.name);
      if (byName !== 0) return byName;
      return a.uid.localeCompare(b.uid);
    });

  const totalPilgrims = visible.length;
  const totalPages = Math.max(1, Math.ceil(totalPilgrims / safePageSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.round(params.page || 1)));
  const start = (safePage - 1) * safePageSize;

  const project = (row: InternalRankedRow, idx: number): LeaderboardEntry => ({
    rank: idx + 1,
    name: row.name,
    avatar: row.avatar,
    verifiedSites: row.verifiedSites,
    badgesEarned: row.badgesEarned,
    theme: row.theme,
    isCurrentUser: Boolean(params.currentUserId && row.uid === params.currentUserId),
  });

  const leaderboard = visible
    .slice(start, start + safePageSize)
    .map((r, i) => project(r, start + i));

  let currentUserEntry: LeaderboardEntry | null = null;
  if (params.currentUserId) {
    const myIdx = visible.findIndex((r) => r.uid === params.currentUserId);
    if (myIdx !== -1) currentUserEntry = project(visible[myIdx], myIdx);
  }

  return {
    leaderboard,
    totalPilgrims,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
    hasMore: safePage < totalPages,
    currentUserEntry,
  };
}
