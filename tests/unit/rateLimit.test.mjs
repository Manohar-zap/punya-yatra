import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";

const ROOT = process.cwd();
const source = fs.readFileSync(path.join(ROOT, "src/lib/rateLimit.ts"), "utf8");
const transpiled = ts.transpileModule(source, {
  fileName: "rateLimit.ts",
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;

const mod = { exports: {} };
new Function("exports", "require", "module", transpiled)(
  mod.exports,
  Module.createRequire(import.meta.url),
  mod
);

const {
  getClientIp,
  hashIdentifier,
  buildRateLimitKey,
  checkRateLimit,
  checkDistributedRateLimit,
  rateLimitHeaders,
} = mod.exports;

test("getClientIp prefers Vercel header and ignores spoofed leftmost X-Forwarded-For", () => {
  const r1 = new Request("https://example.com", {
    headers: {
      "x-vercel-forwarded-for": "203.0.113.10",
      "x-forwarded-for": "1.2.3.4, 198.51.100.9",
    },
  });
  assert.equal(getClientIp(r1), "203.0.113.10");

  // Without Vercel header, take rightmost valid proxy-appended IP, NOT spoofed leftmost
  const r2 = new Request("https://example.com", {
    headers: {
      "x-forwarded-for": "1.1.1.1, 198.51.100.77",
    },
  });
  assert.equal(getClientIp(r2), "198.51.100.77");

  // Invalid / malformed IP headers safely return "unknown"
  const r3 = new Request("https://example.com", {
    headers: {
      "x-forwarded-for": "999.999.999.999, not-an-ip",
    },
  });
  assert.equal(getClientIp(r3), "unknown");
});

test("buildRateLimitKey hashes user IDs and client IPs (never stores raw IP)", () => {
  const req = new Request("https://example.com", {
    headers: { "x-vercel-forwarded-for": "203.0.113.42" },
  });
  const anon = buildRateLimitKey("geocode", null, req);
  assert.equal(anon.authenticated, false);
  assert.ok(!anon.key.includes("203.0.113.42"));
  assert.equal(anon.key, `py:rl:geocode:ip:${hashIdentifier("203.0.113.42")}`);

  const authed = buildRateLimitKey("checkin-post", "user_abc123", req);
  assert.equal(authed.authenticated, true);
  assert.ok(!authed.key.includes("user_abc123"));
});

test("in-memory checkRateLimit enforces threshold, Retry-After, and window expiry", () => {
  const key = "rl-expiry-" + Date.now();
  const t0 = 1_000_000;
  assert.equal(checkRateLimit(key, 2, 10_000, t0).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000, t0 + 100).allowed, true);
  const blocked = checkRateLimit(key, 2, 10_000, t0 + 200);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 1);

  // After window elapses, resets cleanly
  const reset = checkRateLimit(key, 2, 10_000, t0 + 10_001);
  assert.equal(reset.allowed, true);
  assert.equal(reset.remaining, 1);
});

test("checkDistributedRateLimit uses Upstash REST pipeline when configured and returns 429 headers", async () => {
  const origUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = globalThis.fetch;

  process.env.UPSTASH_REDIS_REST_URL = "https://mock-redis.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";

  let callCount = 0;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://mock-redis.upstash.io/pipeline");
    assert.equal(init.headers.Authorization, "Bearer mock-token");
    callCount += 1;
    return new Response(
      JSON.stringify([
        { result: callCount <= 2 ? callCount : 3 },
        { result: 1 },
        { result: 42_000 },
      ]),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  try {
    const key = "upstash-test-" + Date.now();
    const a1 = await checkDistributedRateLimit(key, 2, 60_000);
    assert.equal(a1.backend, "upstash");
    assert.equal(a1.allowed, true);

    const a2 = await checkDistributedRateLimit(key, 2, 60_000);
    assert.equal(a2.allowed, true);
    assert.equal(a2.remaining, 0);

    const blocked = await checkDistributedRateLimit(key, 2, 60_000);
    assert.equal(blocked.backend, "upstash");
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.retryAfterSec, 42);

    const headers = rateLimitHeaders(blocked);
    assert.equal(headers["Retry-After"], "42");
    assert.equal(headers["X-RateLimit-Limit"], "2");
    assert.equal(headers["X-RateLimit-Remaining"], "0");
  } finally {
    globalThis.fetch = origFetch;
    if (origUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = origUrl;
    if (origTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = origTok;
  }
});

test("checkDistributedRateLimit safely falls back to memory when Upstash fails", async () => {
  const origUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = globalThis.fetch;

  process.env.UPSTASH_REDIS_REST_URL = "https://mock-redis.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";
  globalThis.fetch = async () => {
    throw new Error("Network down");
  };

  try {
    const key = "fallback-test-" + Date.now();
    const res1 = await checkDistributedRateLimit(key, 1, 60_000);
    assert.equal(res1.backend, "memory");
    assert.equal(res1.allowed, true);

    const res2 = await checkDistributedRateLimit(key, 1, 60_000);
    assert.equal(res2.backend, "memory");
    assert.equal(res2.allowed, false);
    assert.ok(res2.retryAfterSec >= 1);
  } finally {
    globalThis.fetch = origFetch;
    if (origUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = origUrl;
    if (origTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = origTok;
  }
});
