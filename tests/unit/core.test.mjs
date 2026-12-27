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

  const fn = new Function("exports", "require", "module", "__filename", "__dirname", transpiled);
  fn(mod.exports, localRequire, mod, absPath, path.dirname(absPath));
  return mod.exports;
}

const { haversineKm, formatDistance } = loadTs(path.join(ROOT, "src/lib/geo.ts"));
const { buildStoredPayload, expandStoredVisits, VALID_SITE_IDS } = loadTs(
  path.join(ROOT, "src/lib/compactProgress.ts")
);
const { resolveSealTier, getMapsListStatus, CIRCUIT_SCOPE_NOTES } = loadTs(
  path.join(ROOT, "src/lib/trust.ts")
);
const { isValidCoordinate, normalizePastDateIso, validateDataset } = loadTs(
  path.join(ROOT, "src/lib/validation/pilgrimageSchema.ts")
);
const { PILGRIMAGE_GROUPS } = loadTs(path.join(ROOT, "src/data/pilgrimages.ts"));
const { SHARED_MAPS_LIST_URLS } = loadTs(path.join(ROOT, "src/data/sharedMapsLists.ts"));
const { checkRateLimit } = loadTs(path.join(ROOT, "src/lib/rateLimit.ts"));

test("haversineKm is accurate at 0, ~3 km and ~10 km geofence boundaries", () => {
  assert.equal(haversineKm(20.888, 70.4012, 20.888, 70.4012), 0);

  // ~0.027 deg latitude ~= 3.00 km
  const d3 = haversineKm(20.0, 70.0, 20.0269, 70.0);
  assert.ok(d3 > 2.95 && d3 <= 3.0, `Expected ~2.99 km, got ${d3}`);

  // ~0.0905 deg latitude ~= 10.06 km (just outside 10 km)
  const dOut = haversineKm(20.0, 70.0, 20.0905, 70.0);
  assert.ok(dOut > 10.0, `Expected >10 km, got ${dOut}`);

  // Exact formatting checks
  assert.equal(formatDistance(0.45), "450 m");
  assert.equal(formatDistance(3.24), "3.2 km");
  assert.equal(formatDistance(128.7), "129 km");
});

test("compactProgress round-trips Gold & Silver visits and gives Gold precedence", () => {
  const goldSite = "jyo-1";
  const silverSite = "jyo-2";
  const payload = buildStoredPayload({
    visits: {
      [goldSite]: { visitedAt: "2026-12-20T10:00:00.000Z", verifiedByGps: true, note: "Om Namah Shivaya" },
      [silverSite]: { visitedAt: "2024-05-10T12:00:00.000Z", verifiedByGps: false, note: "Family trip" },
      "fake-id-999": { visitedAt: "2026-01-01T00:00:00.000Z", verifiedByGps: true },
    },
    pilgrimName: "Test Yatri",
    selectedTheme: "shiva",
  });

  assert.equal(typeof payload.b, "string");
  assert.equal(typeof payload.u, "string");

  const expanded = expandStoredVisits(payload);
  assert.equal(expanded[goldSite]?.verifiedByGps, true);
  assert.equal(expanded[goldSite]?.note, "Om Namah Shivaya");
  assert.equal(expanded[silverSite]?.verifiedByGps, false);
  assert.equal(expanded[silverSite]?.visitedAt, "2024-05-10T00:00:00.000Z");
  assert.equal(expanded["fake-id-999"], undefined);
  assert.ok(VALID_SITE_IDS.has("ram-1"));
});

test("resolveSealTier auto-assigns gold, mixed, and silver strictly from visit counts", () => {
  assert.equal(resolveSealTier(0, 0), "gold"); // preview
  assert.equal(resolveSealTier(5, 5), "gold"); // 100% live checks
  assert.equal(resolveSealTier(5, 2), "mixed"); // both live & past visits
  assert.equal(resolveSealTier(5, 0), "silver"); // only past visits
  assert.equal(resolveSealTier(1, 1), "gold");
  assert.equal(resolveSealTier(1, 0), "silver");
});

test("isValidCoordinate and normalizePastDateIso reject malformed/out-of-range values", () => {
  assert.equal(isValidCoordinate(20.888, 70.4012), true);
  assert.equal(isValidCoordinate(0, 0), false);
  assert.equal(isValidCoordinate(95, 70), false);
  assert.equal(isValidCoordinate(20, 190), false);
  assert.equal(isValidCoordinate(Number.NaN, 70), false);
  assert.equal(isValidCoordinate("20", 70), false);

  assert.equal(normalizePastDateIso("2022-03-14T08:00:00Z", "2026-12-27"), "2022-03-14T00:00:00.000Z");
  assert.equal(normalizePastDateIso("1995-01-01", "2026-12-27"), "2026-12-27T00:00:00.000Z");
  assert.equal(normalizePastDateIso("2099-01-01", "2026-12-27"), "2026-12-27T00:00:00.000Z");
  assert.equal(normalizePastDateIso("not-a-date", "2026-12-27"), "2026-12-27T00:00:00.000Z");
});

test("full pilgrimage dataset passes release integrity gate (0 dup IDs, valid coords, 37 valid Maps links)", () => {
  const result = validateDataset(PILGRIMAGE_GROUPS, SHARED_MAPS_LIST_URLS);
  assert.equal(result.ok, true, `Validation errors: ${JSON.stringify(result.errors)}`);
  assert.equal(PILGRIMAGE_GROUPS.length, 44);
  assert.equal(Object.keys(SHARED_MAPS_LIST_URLS).length, 37);

  assert.equal(getMapsListStatus("jyotirlingas").status, "linked");
  assert.equal(getMapsListStatus("divya-desams").status, "fallback");
  assert.ok(CIRCUIT_SCOPE_NOTES["shakti-peethas"]);
});

test("rateLimit enforces sliding-window caps cleanly", () => {
  const key = "unit-test-rl-" + Date.now();
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  const blocked = checkRateLimit(key, 2, 10_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});
