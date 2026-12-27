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

const { PILGRIMAGE_GROUPS } = loadTs(path.join(ROOT, "src/data/pilgrimages.ts"));
const { FESTIVAL_EVENTS } = loadTs(path.join(ROOT, "src/data/festivals.ts"));
const {
  filterFestivals,
  getFestivalLocations,
  getCalendarSystemLabel,
} = loadTs(path.join(ROOT, "src/lib/festivalCalendar.ts"));
const {
  buildCircuitOfflinePack,
  buildPlanOfflinePack,
  isPackOutdated,
  formatBytes,
  getOfflineStorageStats,
  saveOfflinePack,
  loadOfflinePacks,
  removeOfflinePack,
  clearAllOfflinePacks,
} = loadTs(path.join(ROOT, "src/lib/offlineYatra.ts"));

test("FESTIVAL_EVENTS reference real circuits, valid months, HTTPS sources, and mark lunar dates tentative", () => {
  const validGroupIds = new Set(PILGRIMAGE_GROUPS.map((g) => g.id));
  const seenIds = new Set();

  assert.ok(FESTIVAL_EVENTS.length >= 25, "Expected curated coverage of major Hindu festivals");

  for (const ev of FESTIVAL_EVENTS) {
    assert.ok(!seenIds.has(ev.id), `Duplicate festival ID: ${ev.id}`);
    seenIds.add(ev.id);
    assert.ok(ev.name.trim().length > 0, `${ev.id} missing name`);
    assert.ok(ev.description.trim().length > 20, `${ev.id} description too short`);
    assert.ok(ev.monthIndices.length > 0, `${ev.id} missing monthIndices`);
    for (const m of ev.monthIndices) {
      assert.ok(Number.isInteger(m) && m >= 1 && m <= 12, `Invalid month ${m} on ${ev.id}`);
    }
    for (const gid of ev.groupIds) {
      assert.ok(validGroupIds.has(gid), `Festival ${ev.id} references unknown circuit "${gid}"`);
    }
    assert.ok(ev.sources.length >= 1, `${ev.id} must include at least one source`);
    for (const src of ev.sources) {
      assert.ok(src.url?.startsWith("https://"), `Non-HTTPS source in ${ev.id}: ${src.url}`);
    }
    if (ev.calendarSystem === "lunar_panchanga" || ev.calendarSystem === "cyclical") {
      assert.equal(ev.isTentative, true, `${ev.id} lunar/cyclical event must be marked tentative`);
    }
  }
});

test("filterFestivals filters accurately by deity, circuit, location, month, calendarSystem, and search query", () => {
  const shivaMarch = filterFestivals(FESTIVAL_EVENTS, {
    deityCategory: "shiva",
    month: 3,
  });
  assert.ok(shivaMarch.some((e) => e.id === "fest-maha-shivaratri"));

  const byCircuit = filterFestivals(FESTIVAL_EVENTS, {
    groupId: "arupadai-veedu",
  });
  assert.ok(byCircuit.length >= 2);
  assert.ok(byCircuit.every((e) => e.groupIds.includes("arupadai-veedu")));

  const solarFixed = filterFestivals(FESTIVAL_EVENTS, {
    calendarSystem: "solar",
    query: "Makar Sankranti",
  });
  assert.equal(solarFixed.length, 1);
  assert.equal(solarFixed[0].id, "fest-makar-sankranti");
  assert.equal(solarFixed[0].isTentative, false);

  const locations = getFestivalLocations(FESTIVAL_EVENTS);
  assert.ok(locations.includes("Tamil Nadu"));
  assert.equal(getCalendarSystemLabel("lunar_panchanga"), "Lunar Panchanga");
});

test("Offline Yatra packs build accurately, detect outdated counts, and persist/remove via storage + Cache API", async () => {
  const pack = buildCircuitOfflinePack("jyotirlingas");
  assert.ok(pack);
  assert.equal(pack.packId, "circuit:jyotirlingas");
  assert.equal(pack.siteCount, 12);
  assert.ok(pack.estimatedBytes > 500);
  assert.ok(pack.sharedMapsListUrl?.startsWith("https://"));
  assert.ok(pack.heritage !== null);
  assert.ok(pack.relatedFestivals.some((f) => f.id === "fest-maha-shivaratri"));
  assert.equal(isPackOutdated(pack), false);
  assert.equal(isPackOutdated({ ...pack, siteCount: 11 }), true);
  assert.equal(isPackOutdated({ ...pack, version: "0.0.1" }), true);

  const planPack = buildPlanOfflinePack({
    id: "pl-test-1",
    name: "Weekend Shiva Yatra",
    startLabel: "Pune",
    startLat: 18.5204,
    startLng: 73.8567,
    days: 2,
    siteIds: ["jyo-1", "jyo-5"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  assert.ok(planPack);
  assert.equal(planPack.kind, "plan");
  assert.equal(planPack.siteCount, 2);
  assert.ok(typeof planPack.sites[0].legStraightLineKm === "number");

  // Mock browser window, localStorage, and Cache Storage
  const store = new Map();
  const cachedUrls = new Set();
  const origWindow = globalThis.window;
  const origCaches = globalThis.caches;
  const origFetch = globalThis.fetch;

  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  globalThis.caches = {
    open: async () => ({
      put: async (k) => { cachedUrls.add(k); },
      delete: async (k) => { cachedUrls.delete(k); return true; },
    }),
    delete: async () => { cachedUrls.clear(); return true; },
  };
  globalThis.fetch = async () => new Response("img", { status: 200 });

  try {
    const saved = await saveOfflinePack(pack);
    assert.equal(saved.ok, true);
    assert.equal(loadOfflinePacks().length, 1);
    assert.ok([...cachedUrls].some((u) => u.includes("circuit%3Ajyotirlingas")));

    await saveOfflinePack(planPack);
    const stats = getOfflineStorageStats(loadOfflinePacks());
    assert.equal(stats.circuitCount, 1);
    assert.equal(stats.planCount, 1);
    assert.equal(stats.totalSites, 14);
    assert.match(formatBytes(stats.totalBytes), /(KB|MB|B)/);

    await removeOfflinePack(pack.packId);
    assert.equal(loadOfflinePacks().length, 1);

    await clearAllOfflinePacks();
    assert.equal(loadOfflinePacks().length, 0);
  } finally {
    globalThis.window = origWindow;
    globalThis.caches = origCaches;
    globalThis.fetch = origFetch;
  }
});

test("Service Worker public/sw.js exists and never caches /api/ routes", () => {
  const swPath = path.join(ROOT, "public/sw.js");
  assert.ok(fs.existsSync(swPath), "public/sw.js missing");
  const sw = fs.readFileSync(swPath, "utf8");
  assert.ok(sw.includes('url.pathname.startsWith("/api/")'));
  assert.ok(sw.includes("url.origin !== self.location.origin"));
  assert.ok(sw.includes("punya-yatra-offline-v1"));
});
