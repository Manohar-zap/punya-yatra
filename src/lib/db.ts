import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Lazy-initialized Neon Serverless Postgres client (HTTP driver).
 * Safe at Next.js build time: never throws when DATABASE_URL is absent.
 */
let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaReady = false;
let schemaPromise: Promise<void> | null = null;

export function getDatabaseUrl(): string | null {
  const url = (
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL ??
    process.env.POSTGRES_PRISMA_URL
  )?.trim();
  if (!url || !url.startsWith("postgres")) return null;
  return url;
}

export function isDatabaseConfigured(): boolean {
  return getDatabaseUrl() !== null;
}

export function getDb(): NeonQueryFunction<false, false> | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}

/**
 * Idempotently creates tables and partial indexes once per serverless worker.
 */
export async function ensureSchema(): Promise<boolean> {
  const sql = getDb();
  if (!sql) return false;
  if (schemaReady) return true;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql`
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
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_pilgrim_leaderboard
          ON pilgrim_profiles (
            badges_earned_count DESC,
            verified_sites_count DESC,
            pilgrim_name ASC,
            user_id ASC
          )
          WHERE hide_from_leaderboard = FALSE AND verified_sites_count > 0
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS pilgrim_visits (
          user_id TEXT NOT NULL REFERENCES pilgrim_profiles(user_id) ON DELETE CASCADE,
          site_id TEXT NOT NULL,
          visited_at TIMESTAMPTZ NOT NULL,
          verified_by_gps BOOLEAN NOT NULL DEFAULT FALSE,
          note TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, site_id)
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_pilgrim_visits_user
          ON pilgrim_visits (user_id)
      `;
      schemaReady = true;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  try {
    await schemaPromise;
    return true;
  } catch {
    return false;
  }
}
