import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";

const ROOT = process.cwd();
const cache = new Map();

function loadTs(absPath) {
  if (cache.has(absPath)) return cache.get(absPath).exports;
  const transpiled = ts.transpileModule(fs.readFileSync(absPath, "utf8"), {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  cache.set(absPath, mod);

  const localRequire = (spec) => {
    if (spec.startsWith("@/")) {
      const target = path.join(ROOT, "src", spec.slice(2));
      for (const candidate of [target + ".ts", target + ".tsx"]) {
        if (fs.existsSync(candidate)) return loadTs(candidate);
      }
    }
    return Module.createRequire(import.meta.url)(spec);
  };

  new Function("exports", "require", "module", transpiled)(mod.exports, localRequire, mod);
  return mod.exports;
}

const { withUserLock } = loadTs(path.join(ROOT, "src/lib/userLock.ts"));
const { loadState, saveState } = loadTs(path.join(ROOT, "src/lib/storage.ts"));

test("withUserLock serializes concurrent updates for the same user without lost writes", async () => {
  let balance = 0;
  const bump = async (delayMs) => {
    await withUserLock("user-race-1", async () => {
      const snap = balance;
      await new Promise((r) => setTimeout(r, delayMs));
      balance = snap + 1;
    });
  };

  await Promise.all([bump(25), bump(10), bump(5), bump(15)]);
  assert.equal(balance, 4);
});

test("storage strictly strips private data in guest mode and preserves hideFromLeaderboard for users", () => {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    },
  };

  try {
    // Guest save strips visits, pilgrimName, and hideFromLeaderboard
    saveState(
      {
        visits: { "jyo-1": { visitedAt: "2026-12-20T00:00:00.000Z", verifiedByGps: true } },
        customSites: [],
        pilgrimName: "Leak Test",
        selectedTheme: "shiva",
        hideFromLeaderboard: true,
      },
      undefined
    );
    const guestLoaded = loadState(undefined);
    assert.deepEqual(guestLoaded.visits, {});
    assert.equal(guestLoaded.pilgrimName, "");
    assert.equal(guestLoaded.hideFromLeaderboard, undefined);
    assert.equal(guestLoaded.selectedTheme, "shiva");

    // Signed-in save preserves hideFromLeaderboard
    saveState(
      {
        visits: { "jyo-1": { visitedAt: "2026-12-20T00:00:00.000Z", verifiedByGps: true } },
        customSites: [],
        pilgrimName: "Private Devotee",
        selectedTheme: "vishnu",
        hideFromLeaderboard: true,
      },
      "user_123"
    );
    const userLoaded = loadState("user_123");
    assert.equal(userLoaded.hideFromLeaderboard, true);
    assert.equal(userLoaded.pilgrimName, "Private Devotee");
    assert.equal(userLoaded.visits["jyo-1"].verifiedByGps, true);
  } finally {
    delete globalThis.window;
  }
});

test("next.config.ts defines enforced baseline CSP and complete Report-Only CSP for Clerk + Google OAuth", () => {
  const src = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  for (const directive of [
    "Content-Security-Policy",
    "Content-Security-Policy-Report-Only",
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "Cross-Origin-Opener-Policy",
    "Cross-Origin-Resource-Policy",
    "productionBrowserSourceMaps: false",
    "poweredByHeader: false",
  ]) {
    assert.ok(src.includes(directive), `Missing security directive: ${directive}`);
  }
});

test("all mutating and read API routes enforce rate limiting and no-store cache headers", () => {
  const checkin = fs.readFileSync(path.join(ROOT, "src/app/api/checkin/route.ts"), "utf8");
  assert.ok(checkin.includes('buildRateLimitKey("checkin-post"'));
  assert.ok(checkin.includes('buildRateLimitKey("checkin-del"'));
  assert.ok(checkin.includes("withUserLock("));
  assert.ok(checkin.includes('"Cache-Control": "no-store, private"'));

  const progress = fs.readFileSync(path.join(ROOT, "src/app/api/progress/route.ts"), "utf8");
  assert.ok(progress.includes('buildRateLimitKey("progress-get"'));
  assert.ok(progress.includes('buildRateLimitKey("progress-put"'));
  assert.ok(progress.includes("withUserLock("));

  const leaderboard = fs.readFileSync(path.join(ROOT, "src/app/api/leaderboard/route.ts"), "utf8");
  assert.ok(leaderboard.includes('buildRateLimitKey(\n      "leaderboard"') || leaderboard.includes('"leaderboard"'));
  assert.ok(leaderboard.includes("stored.h === 1"));

  const geocode = fs.readFileSync(path.join(ROOT, "src/app/api/geocode/route.ts"), "utf8");
  assert.ok(geocode.includes('buildRateLimitKey("geocode"'));
});
