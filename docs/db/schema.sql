-- Punya Yatra — Neon Serverless Postgres Schema (idempotent)
-- Region: sin1 (Singapore) · Plan: free_v3
-- Raw GPS coordinates are NEVER persisted; only verification status, timestamp, and optional note.

CREATE TABLE IF NOT EXISTS pilgrim_profiles (
  user_id TEXT PRIMARY KEY,
  pilgrim_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  selected_theme TEXT NOT NULL DEFAULT 'all',
  hide_from_leaderboard BOOLEAN NOT NULL DEFAULT FALSE,
  verified_sites_count INTEGER NOT NULL DEFAULT 0 CHECK (verified_sites_count >= 0),
  badges_earned_count INTEGER NOT NULL DEFAULT 0 CHECK (badges_earned_count >= 0),
  migrated_from_clerk BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partial covering index for instant, unlimited leaderboard pagination
CREATE INDEX IF NOT EXISTS idx_pilgrim_leaderboard
  ON pilgrim_profiles (
    badges_earned_count DESC,
    verified_sites_count DESC,
    pilgrim_name ASC,
    user_id ASC
  )
  WHERE hide_from_leaderboard = FALSE AND verified_sites_count > 0;

CREATE TABLE IF NOT EXISTS pilgrim_visits (
  user_id TEXT NOT NULL REFERENCES pilgrim_profiles(user_id) ON DELETE CASCADE,
  site_id TEXT NOT NULL,
  visited_at TIMESTAMPTZ NOT NULL,
  verified_by_gps BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, site_id)
);

CREATE INDEX IF NOT EXISTS idx_pilgrim_visits_user
  ON pilgrim_visits (user_id);
