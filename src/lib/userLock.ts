import { randomBytes } from "node:crypto";

/**
 * User-scoped async lock for serializing read-modify-write operations on
 * Clerk privateMetadata (POST /api/checkin, DELETE /api/checkin, PUT /api/progress).
 *
 * - When UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN are set, acquires an
 *   atomic cross-instance lock via `SET key token NX PX ttlMs` and releases it
 *   safely via compare-and-delete Lua `EVAL` (so a slow holder never deletes
 *   another worker's lock).
 * - When Upstash env vars are unset or unreachable, safely falls back to a
 *   per-instance promise-chain mutex (does NOT coordinate across concurrent
 *   serverless instances).
 */

const chains = new Map<string, Promise<void>>();
const LOCK_TTL_MS = 8000;
const LOCK_WAIT_MS = 2500;
const UPSTASH_TIMEOUT_MS = 1500;

function getUpstashConfig(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ??
    process.env.KV_REST_API_URL
  )?.trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ??
    process.env.KV_REST_API_TOKEN
  )?.trim();
  if (!url || !token || !url.startsWith("https://")) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

async function runLocalMutex<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = chains.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => current);
  chains.set(key, chained);

  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (chains.get(key) === chained) {
      chains.delete(key);
    }
  }
}

async function upstashCmd(
  cfg: { url: string; token: string },
  command: unknown[]
): Promise<{ ok: boolean; result?: unknown }> {
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { result?: unknown; error?: string };
    if (data?.error) return { ok: false };
    return { ok: true, result: data?.result };
  } catch {
    return { ok: false };
  }
}

export async function withUserLock<T>(
  userId: string,
  fn: () => Promise<T>
): Promise<T> {
  const cfg = getUpstashConfig();
  if (!cfg) {
    return runLocalMutex(userId, fn);
  }

  const lockKey = `py:lock:u:${userId}`;
  const token = randomBytes(12).toString("hex");
  const deadline = Date.now() + LOCK_WAIT_MS;
  let acquired = false;
  let redisReachable = true;

  while (Date.now() < deadline) {
    const res = await upstashCmd(cfg, ["SET", lockKey, token, "NX", "PX", String(LOCK_TTL_MS)]);
    if (!res.ok) {
      redisReachable = false;
      break;
    }
    if (res.result === "OK") {
      acquired = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 80));
  }

  if (!redisReachable) {
    // Graceful fallback to local instance mutex when Redis cannot be reached
    return runLocalMutex(userId, fn);
  }

  if (!acquired) {
    throw new Error("LOCK_TIMEOUT");
  }

  // Also run inside local mutex to avoid redundant contention within the same worker
  try {
    return await runLocalMutex(userId, fn);
  } finally {
    const releaseLua =
      'if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) else return 0 end';
    await upstashCmd(cfg, ["EVAL", releaseLua, 1, lockKey, token]);
  }
}
