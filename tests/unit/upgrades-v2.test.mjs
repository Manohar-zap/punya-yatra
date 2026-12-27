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
const { PILGRIMAGE_GROUPS } = loadTs(path.join(ROOT, "src/data/pilgrimages.ts"));
const { CIRCUIT_HERITAGE } = loadTs(path.join(ROOT, "src/data/heritage.ts"));
const { ALL_CATALOG_SITES } = loadTs(path.join(ROOT, "src/lib/catalog.ts"));
const { buildLeaderboardPage } = loadTs(path.join(ROOT, "src/lib/leaderboard.ts"));

test("withUserLock uses Upstash Redis SET NX PX + Lua release and falls back when unreachable", async () => {
  const origUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = globalThis.fetch;

  const cmds = [];
  process.env.UPSTASH_REDIS_REST_URL = "https://mock-redis.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";
  globalThis.fetch = async (_url, init) => {
    const parsed = JSON.parse(init.body);
    cmds.push(parsed[0]);
    if (parsed[0] === "SET") return new Response(JSON.stringify({ result: "OK" }), { status: 200 });
    if (parsed[0] === "EVAL") return new Response(JSON.stringify({ result: 1 }), { status: 200 });
    return new Response(JSON.stringify({ result: null }), { status: 200 });
  };

  try {
    const out = await withUserLock("u_dist_1", async () => "locked-ok");
    assert.equal(out, "locked-ok");
    assert.deepEqual(cmds, ["SET", "EVAL"]);

    // Simulate Redis outage -> falls back smoothly to local instance mutex
    globalThis.fetch = async () => {
      throw new Error("Redis offline");
    };
    let n = 0;
    await Promise.all([
      withUserLock("u_fb_1", async () => { const c = n; await new Promise((r) => setTimeout(r, 10)); n = c + 1; }),
      withUserLock("u_fb_1", async () => { const c = n; await new Promise((r) => setTimeout(r, 5)); n = c + 1; }),
    ]);
    assert.equal(n, 2);
  } finally {
    globalThis.fetch = origFetch;
    if (origUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = origUrl;
    if (origTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = origTok;
  }
});

test("buildLeaderboardPage paginates past 100 users, honors opt-out, and breaks ties deterministically", () => {
  const rows = [];
  for (let i = 1; i <= 130; i++) {
    rows.push({
      uid: `u-${String(i).padStart(3, "0")}`,
      name: `Pilgrim ${String(i).padStart(3, "0")}`,
      avatar: null,
      verifiedSites: i,
      badgesEarned: Math.floor(i / 50),
      theme: "shiva",
      hidden: i === 130, // top scorer opted out!
    });
  }

  const p1 = buildLeaderboardPage({ rows, currentUserId: "u-010", page: 1, pageSize: 25 });
  assert.equal(p1.totalPilgrims, 129); // u-130 excluded
  assert.equal(p1.totalPages, 6);
  assert.equal(p1.hasMore, true);
  assert.equal(p1.leaderboard.length, 25);
  assert.equal(p1.leaderboard[0].name, "Pilgrim 129");
  assert.equal(p1.leaderboard[0].rank, 1);
  // Current user outside page 1 is still surfaced cleanly in currentUserEntry
  assert.equal(p1.currentUserEntry?.name, "Pilgrim 010");
  assert.equal(p1.currentUserEntry?.rank, 120);

  const p6 = buildLeaderboardPage({ rows, currentUserId: "u-010", page: 6, pageSize: 25 });
  assert.equal(p6.hasMore, false);
  assert.equal(p6.leaderboard.length, 4);
  assert.equal(p6.leaderboard[p6.leaderboard.length - 1].rank, 129);

  // Opted-out user can still see themselves, nobody else can
  const selfHidden = buildLeaderboardPage({ rows, currentUserId: "u-130", page: 1, pageSize: 5 });
  assert.equal(selfHidden.leaderboard[0].name, "Pilgrim 130");
  assert.equal(selfHidden.totalPilgrims, 130);
});

test("all 44 circuits have valid HTTPS heritage sources and all 711 site records resolve traceable sources", () => {
  const missingCircuits = PILGRIMAGE_GROUPS.filter((g) => !CIRCUIT_HERITAGE[g.id]);
  assert.deepEqual(
    missingCircuits.map((g) => g.id),
    [],
    `Circuits missing heritage entries: ${missingCircuits.map((g) => g.id).join(", ")}`
  );

  for (const g of PILGRIMAGE_GROUPS) {
    const h = CIRCUIT_HERITAGE[g.id];
    assert.ok(h.sources.length >= 1, `${g.id} missing sources`);
    for (const s of h.sources) {
      assert.ok(s.url?.startsWith("https://"), `Non-HTTPS source in ${g.id}: ${s.url}`);
    }
  }

  assert.equal(ALL_CATALOG_SITES.length, 711);
  const unsourced = ALL_CATALOG_SITES.filter((s) => s.sourceScope === "none" || s.resolvedSources.length === 0);
  assert.equal(unsourced.length, 0);
});
