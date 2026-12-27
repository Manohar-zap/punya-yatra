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
  const source = fs.readFileSync(absPath, "utf8");
  const transpiled = ts.transpileModule(source, {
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
      for (const candidate of [target + ".ts", target + ".tsx", path.join(target, "index.ts")]) {
        if (fs.existsSync(candidate)) return loadTs(candidate);
      }
    }
    if (spec.startsWith(".")) {
      const target = path.resolve(path.dirname(absPath), spec);
      for (const candidate of [target, target + ".ts", target + ".tsx"]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return loadTs(candidate);
      }
    }
    return Module.createRequire(import.meta.url)(spec);
  };

  new Function("exports", "require", "module", "__filename", "__dirname", transpiled)(
    mod.exports, localRequire, mod, absPath, path.dirname(absPath)
  );
  return mod.exports;
}

const {
  ALL_CATALOG_SITES,
  CANONICAL_UNIQUE_PLACE_COUNT,
  countUniqueCanonicalVisited,
  getRelatedCircuitsForSite,
  searchCatalogSites,
} = loadTs(path.join(ROOT, "src/lib/catalog.ts"));
const { CIRCUIT_HERITAGE } = loadTs(path.join(ROOT, "src/data/heritage.ts"));
const {
  deduplicateSitesByCanonical,
  orderStopsNearestStraightLine,
  computePlanSummary,
  encodeShareablePlan,
  decodeShareablePlan,
} = loadTs(path.join(ROOT, "src/lib/yatraPlanner.ts"));
const { SHARED_MAPS_LIST_URLS } = loadTs(path.join(ROOT, "src/data/sharedMapsLists.ts"));
const { buildStoredPayload, expandStoredVisits } = loadTs(path.join(ROOT, "src/lib/compactProgress.ts"));

const SITE_BY_ID = new Map(ALL_CATALOG_SITES.map((s) => [s.id, s]));
const VALID_IDS = new Set(ALL_CATALOG_SITES.map((s) => s.id));

test("canonical deduplication prevents double-counting shared sacred places", () => {
  // Badrinath appears 5 times across circuits; should count as 1 canonical place
  const badri = countUniqueCanonicalVisited(["cd-1", "ccd-4", "sb-1", "svv-7", "ddx-104"]);
  assert.equal(badri.totalUnique, 1);
  assert.equal(badri.byGroupAliasCount, 5);

  // Co-located DISTINCT shrines (Maa Bimala vs Jagannath) stay distinct
  const puri = countUniqueCanonicalVisited(["cd-3", "sp-bimala", "odi-1"]);
  assert.equal(puri.totalUnique, 2);

  // Related circuits lookup returns all 4 circuits containing Kedarnath
  const kedarCircuits = getRelatedCircuitsForSite("jyo-5");
  assert.ok(kedarCircuits.length >= 4);
  assert.ok(CANONICAL_UNIQUE_PLACE_COUNT < ALL_CATALOG_SITES.length);
});

test("entity type classification distinguishes cities, rivers, lakes, confluences & mountains", () => {
  assert.equal(SITE_BY_ID.get("spu-4").resolvedEntityType, "city");
  assert.equal(SITE_BY_ID.get("ps-1").resolvedEntityType, "lake");
  assert.equal(SITE_BY_ID.get("ssn-1").resolvedEntityType, "river");
  assert.equal(SITE_BY_ID.get("ram-9").resolvedEntityType, "route_waypoint");
  assert.equal(SITE_BY_ID.get("ppx-274").resolvedEntityType, "mountain");
  assert.equal(SITE_BY_ID.get("ppx-274").resolvedEditorialStatus, "disputed");
  assert.equal(SITE_BY_ID.get("jyo-1").resolvedEntityType, "temple");
});

test("searchCatalogSites filters by query, entity type and editorial status", () => {
  const lakes = searchCatalogSites({ entityType: "lake", limit: 20 });
  assert.ok(lakes.length >= 5);
  assert.ok(lakes.every((s) => s.resolvedEntityType === "lake"));

  const disputed = searchCatalogSites({ editorialStatus: "disputed", limit: 20 });
  assert.ok(disputed.some((s) => s.id === "ppx-274"));

  const nepal = searchCatalogSites({ query: "nepal", limit: 20 });
  assert.ok(nepal.some((s) => s.country === "Nepal"));
});

test("Yatra Planner deduplicates, separates international stops, and round-trips share URLs", () => {
  const raw = [
    SITE_BY_ID.get("jyo-11"), // Rameswaram (India)
    SITE_BY_ID.get("cd-4"),   // Duplicate Rameswaram -> merged!
    SITE_BY_ID.get("ppx-273"), // Pashupatinath (Nepal)
    SITE_BY_ID.get("jyo-1"),  // Somnath (India)
  ];
  const deduped = deduplicateSitesByCanonical(raw);
  assert.equal(deduped.length, 3);

  // Domestic stops ordered first, cross-border (Nepal) grouped after
  const ordered = orderStopsNearestStraightLine(raw, 12.9716, 77.5946);
  assert.equal(ordered[ordered.length - 1].country, "Nepal");

  const summary = computePlanSummary(ordered, 12.9716, 77.5946, 5);
  assert.equal(summary.stops.length, 3);
  assert.equal(summary.hasInternationalStops, true);
  assert.deepEqual(summary.internationalCountries, ["Nepal"]);
  assert.ok(summary.totalStraightLineKm > 1000);
  assert.equal(summary.estimatedStopsPerDay, 0.6);

  // Share token round-trip strips unknown IDs
  const token = encodeShareablePlan({
    name: "Test Yatra",
    startLabel: "Bengaluru",
    startLat: 12.9716,
    startLng: 77.5946,
    days: 5,
    siteIds: ["jyo-1", "ppx-273", "fake-bad-id"],
  });
  const decoded = decodeShareablePlan(token, VALID_IDS);
  assert.equal(decoded.name, "Test Yatra");
  assert.deepEqual(decoded.siteIds, ["jyo-1", "ppx-273"]);
  assert.equal(decodeShareablePlan("not-valid-base64!!!", VALID_IDS), null);
});

test("every heritage entry contains valid HTTPS references and Ahobilam pins are distinct", () => {
  for (const [groupId, info] of Object.entries(CIRCUIT_HERITAGE)) {
    assert.ok(info.sources.length >= 1, `${groupId} missing sources`);
    for (const src of info.sources) {
      if (src.url) assert.ok(src.url.startsWith("https://"), `Invalid URL in ${groupId}`);
    }
  }

  // All 9 Nava Narasimha shrines now have distinct coords (not collapsed to one town pin)
  const nnrCoords = new Set(
    [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
      const s = SITE_BY_ID.get(`nnr-${n}`);
      return `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`;
    })
  );
  assert.equal(nnrCoords.size, 9);

  // Verified live redirect check saved 37/37 Maps URLs
  assert.equal(Object.keys(SHARED_MAPS_LIST_URLS).length, 37);
});

test("compactProgress preserves hideFromLeaderboard opt-out flag across encode/decode", () => {
  const payload = buildStoredPayload({
    visits: { "jyo-1": { visitedAt: "2026-12-20T00:00:00.000Z", verifiedByGps: true } },
    pilgrimName: "Private Yatri",
    selectedTheme: "shiva",
    hideFromLeaderboard: true,
  });
  assert.equal(payload.h, 1);
  const expanded = expandStoredVisits(payload);
  assert.equal(expanded["jyo-1"].verifiedByGps, true);
});
