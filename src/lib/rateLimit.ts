import { createHash } from "node:crypto";

/**
 * Rate limiter with optional Upstash Redis REST backend (free tier supported)
 * and automatic safe fallback to per-instance in-memory limiting.
 *
 * Security notes:
 * - Only server-side env vars UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are read.
 * - Client IPs are hashed (SHA-256 truncated) before forming rate-limit keys.
 * - Prefers Vercel edge-verified headers over client-modifiable X-Forwarded-For left values.
 *
 * Fallback limitation:
 * - When Upstash env vars are unset or Upstash is unreachable, the in-memory Map applies
 *   per serverless instance only and does NOT synchronize counts across concurrent instances
 *   or cold starts.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSec: number;
  backend: "upstash" | "memory";
}

const buckets = new Map<string, { count: number; resetAt: number }>();
const MAX_BUCKETS = 2000;
const UPSTASH_TIMEOUT_MS = 1500;
const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_RE = /^[0-9a-fA-F:]+$/;

function sanitizeIpCandidate(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 45) return null;
  if (IPV4_RE.test(trimmed)) {
    const valid = trimmed.split(".").every((o) => Number(o) <= 255);
    return valid ? trimmed : null;
  }
  if (trimmed.includes(":") && IPV6_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return null;
}

/**
 * Extracts a client IP without blindly trusting client-supplied X-Forwarded-For prefixes.
 * Priority:
 * 1. x-vercel-forwarded-for (set by Vercel Edge, overwrites client value)
 * 2. x-real-ip (set by reverse proxy)
 * 3. Rightmost valid entry in x-forwarded-for (proxy-appended hop, never client-controlled leftmost)
 */
export function getClientIp(req: Request): string {
  const vercelFwd = req.headers.get("x-vercel-forwarded-for");
  if (vercelFwd) {
    const first = sanitizeIpCandidate(vercelFwd.split(",")[0]);
    if (first) return first;
  }

  const realIp = sanitizeIpCandidate(req.headers.get("x-real-ip"));
  if (realIp) return realIp;

  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((p) => p.trim()).filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i--) {
      const candidate = sanitizeIpCandidate(parts[i]);
      if (candidate) return candidate;
    }
  }

  return "unknown";
}

export function hashIdentifier(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

export function buildRateLimitKey(
  scope: string,
  userId: string | null | undefined,
  req: Request
): { key: string; authenticated: boolean } {
  if (userId && userId.trim()) {
    return {
      key: `py:rl:${scope}:u:${hashIdentifier(userId)}`,
      authenticated: true,
    };
  }
  return {
    key: `py:rl:${scope}:ip:${hashIdentifier(getClientIp(req))}`,
    authenticated: false,
  };
}

/**
 * Synchronous per-instance fallback limiter (kept exported for unit tests & compatibility).
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, v] of buckets) {
      if (v.resetAt <= nowMs) buckets.delete(k);
    }
  }

  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= nowMs) {
    buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, maxRequests - 1),
    };
  }

  if (entry.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - nowMs) / 1000)),
      remaining: 0,
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, maxRequests - entry.count),
  };
}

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

/**
 * Distributed fixed-window limiter using Upstash Redis REST pipeline (INCR + PEXPIRE NX + PTTL).
 * Falls back safely to per-instance in-memory limiting if env vars are absent or Upstash fails.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const cfg = getUpstashConfig();
  if (cfg) {
    try {
      const res = await fetch(`${cfg.url}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", key],
          ["PEXPIRE", key, String(windowMs), "NX"],
          ["PTTL", key],
        ]),
        signal: AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
        cache: "no-store",
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: unknown; error?: string }>;
        const count = Number(data?.[0]?.result);
        const ttlMs = Number(data?.[2]?.result);
        if (Number.isFinite(count) && count >= 1 && !data.some((d) => d?.error)) {
          const allowed = count <= maxRequests;
          const retryAfterSec = allowed
            ? 0
            : Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : windowMs) / 1000));
          return {
            allowed,
            remaining: Math.max(0, maxRequests - count),
            limit: maxRequests,
            retryAfterSec,
            backend: "upstash",
          };
        }
      }
    } catch {
      // Safe fallback to in-memory limiter if shared Redis is unreachable or times out
    }
  }

  const local = checkRateLimit(key, maxRequests, windowMs);
  return {
    allowed: local.allowed,
    remaining: local.remaining,
    limit: maxRequests,
    retryAfterSec: local.retryAfterSec,
    backend: "memory",
  };
}

export function rateLimitHeaders(rl: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(rl.limit),
    "X-RateLimit-Remaining": String(rl.remaining),
    ...(rl.allowed ? {} : { "Retry-After": String(rl.retryAfterSec) }),
  };
}
