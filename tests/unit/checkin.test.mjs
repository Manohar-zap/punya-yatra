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

const { ALL_SITES } = loadTs(path.join(ROOT, "src/data/pilgrimages.ts"));
const {
  validateCheckinRequest,
  applyProgressVisitUpdates,
  MAX_ACCEPTABLE_ACCURACY_M,
  MAX_INCOMING_VISIT_KEYS,
} = loadTs(path.join(ROOT, "src/lib/checkinValidation.ts"));
const { VALID_SITE_IDS } = loadTs(path.join(ROOT, "src/lib/compactProgress.ts"));

const SITE_MAP = new Map(ALL_SITES.map((s) => [s.id, s]));
const SOMNATH = SITE_MAP.get("jyo-1"); // 20.888, 70.4012
const SERVER_NOW = "2026-12-27T05:00:00.000Z";

test("rejects malformed or non-object request payloads", () => {
  for (const bad of [null, undefined, "string", 123, []]) {
    const r = validateCheckinRequest(bad, SITE_MAP, {}, SERVER_NOW);
    assert.equal(r.ok, false);
    assert.equal(r.status, 400);
  }
});

test("rejects unknown, empty, or prototype shrine IDs", () => {
  for (const siteId of ["", "   ", "unknown-shrine-99", "__proto__", "constructor"]) {
    const r = validateCheckinRequest(
      { siteId, lat: SOMNATH.lat, lng: SOMNATH.lng, accuracy: 25 },
      SITE_MAP,
      {},
      SERVER_NOW
    );
    assert.equal(r.ok, false);
    assert.equal(r.status, 400);
  }
});

test("rejects invalid, coerced, out-of-range, and Null Island coordinates", () => {
  const badCoords = [
    [Number.NaN, 70.4],
    [20.8, Number.POSITIVE_INFINITY],
    [91, 70.4],
    [-90.1, 70.4],
    [20.8, 181],
    [20.8, -180.5],
    [0, 0],
    ["20.888", 70.4012],
    [null, 70.4012],
    [true, 70.4012],
    [20.888, ""],
    [undefined, undefined],
  ];
  for (const [lat, lng] of badCoords) {
    const r = validateCheckinRequest(
      { siteId: SOMNATH.id, lat, lng, accuracy: 25 },
      SITE_MAP,
      {},
      SERVER_NOW
    );
    assert.equal(r.ok, false, `Should reject (${String(lat)}, ${String(lng)})`);
    assert.equal(r.status, 400);
  }
});

test("rejects missing, invalid, zero, negative, and excessive GPS accuracy", () => {
  for (const badAcc of [undefined, null, 0, -1, -500, Number.NaN, Number.POSITIVE_INFINITY, "50", true]) {
    const r = validateCheckinRequest(
      { siteId: SOMNATH.id, lat: SOMNATH.lat, lng: SOMNATH.lng, accuracy: badAcc },
      SITE_MAP,
      {},
      SERVER_NOW
    );
    assert.equal(r.ok, false, `Should reject accuracy=${String(badAcc)}`);
    assert.equal(r.status, 400);
  }

  const tooCoarse = validateCheckinRequest(
    {
      siteId: SOMNATH.id,
      lat: SOMNATH.lat,
      lng: SOMNATH.lng,
      accuracy: MAX_ACCEPTABLE_ACCURACY_M + 1,
    },
    SITE_MAP,
    {},
    SERVER_NOW
  );
  assert.equal(tooCoarse.ok, false);
  assert.equal(tooCoarse.status, 422);

  // Exact threshold accepted
  const atThreshold = validateCheckinRequest(
    {
      siteId: SOMNATH.id,
      lat: SOMNATH.lat,
      lng: SOMNATH.lng,
      accuracy: MAX_ACCEPTABLE_ACCURACY_M,
    },
    SITE_MAP,
    {},
    SERVER_NOW
  );
  assert.equal(atThreshold.ok, true);
});

test("enforces 3 km direct zone, 10 km accepted radius, and rejects outside radius with 403", () => {
  // ~1 km north
  const direct = validateCheckinRequest(
    { siteId: SOMNATH.id, lat: SOMNATH.lat + 0.009, lng: SOMNATH.lng, accuracy: 30 },
    SITE_MAP,
    {},
    SERVER_NOW
  );
  assert.equal(direct.ok, true);
  assert.equal(direct.directZone, true);
  assert.equal(direct.verificationMethod, "browser_geolocation");

  // ~6 km north
  const outer = validateCheckinRequest(
    { siteId: SOMNATH.id, lat: SOMNATH.lat + 0.054, lng: SOMNATH.lng, accuracy: 30 },
    SITE_MAP,
    {},
    SERVER_NOW
  );
  assert.equal(outer.ok, true);
  assert.equal(outer.directZone, false);
  assert.ok(outer.distanceKm > 3 && outer.distanceKm <= 10);

  // ~12 km north (rejected)
  const tooFar = validateCheckinRequest(
    { siteId: SOMNATH.id, lat: SOMNATH.lat + 0.108, lng: SOMNATH.lng, accuracy: 30 },
    SITE_MAP,
    {},
    SERVER_NOW
  );
  assert.equal(tooFar.ok, false);
  assert.equal(tooFar.status, 403);
  assert.ok(tooFar.body.distanceKm > 10);
});

test("rejects duplicate check-in when already Gold-verified and ignores spoofed client fields", () => {
  const existing = {
    [SOMNATH.id]: {
      visitedAt: "2026-12-01T00:00:00.000Z",
      verifiedByGps: true,
    },
  };
  const dup = validateCheckinRequest(
    { siteId: SOMNATH.id, lat: SOMNATH.lat, lng: SOMNATH.lng, accuracy: 20 },
    SITE_MAP,
    existing,
    SERVER_NOW
  );
  assert.equal(dup.ok, false);
  assert.equal(dup.status, 409);
  assert.equal(dup.body.duplicate, true);
  assert.equal(dup.body.alreadyVerified, true);
  assert.equal(dup.body.visitedAt, "2026-12-01T00:00:00.000Z");

  // Client attempts to inject fake timestamp & flags on a fresh valid check-in
  const spoofAttempt = validateCheckinRequest(
    {
      siteId: SOMNATH.id,
      lat: SOMNATH.lat,
      lng: SOMNATH.lng,
      accuracy: 15,
      visitedAt: "2019-01-01T00:00:00.000Z",
      verifiedByGps: true,
      distanceKm: 0,
      directZone: true,
    },
    SITE_MAP,
    {},
    SERVER_NOW
  );
  assert.equal(spoofAttempt.ok, true);
  assert.equal(spoofAttempt.visitedAt, SERVER_NOW);

  // Upgrading an existing Silver visit via valid live location check IS allowed
  const upgrade = validateCheckinRequest(
    { siteId: SOMNATH.id, lat: SOMNATH.lat, lng: SOMNATH.lng, accuracy: 20 },
    SITE_MAP,
    { [SOMNATH.id]: { visitedAt: "2022-01-01T00:00:00.000Z", verifiedByGps: false } },
    SERVER_NOW
  );
  assert.equal(upgrade.ok, true);
  assert.equal(upgrade.visitedAt, SERVER_NOW);
});

test("applyProgressVisitUpdates protects Gold visits, allows Silver workflow, and blocks spoofing", () => {
  const existing = {
    "jyo-1": { visitedAt: "2026-11-10T00:00:00.000Z", verifiedByGps: true, note: "Old note" },
    "jyo-2": { visitedAt: "2023-04-15T00:00:00.000Z", verifiedByGps: false },
  };
  const res = applyProgressVisitUpdates(
    existing,
    {
      "jyo-1": { visitedAt: "2010-01-01T00:00:00.000Z", verifiedByGps: false, note: "Updated note\u0007" },
      "jyo-2": { visitedAt: "2022-08-05T00:00:00.000Z", verifiedByGps: true, note: "Past visit" },
      "jyo-3": { visitedAt: "2026-12-20T00:00:00.000Z", verifiedByGps: true }, // spoof Gold -> ignored
      "jyo-4": { visitedAt: "2021-02-14T00:00:00.000Z", verifiedByGps: false, note: "Silver OK" },
      "fake-999": { visitedAt: "2021-02-14T00:00:00.000Z", verifiedByGps: false },
    },
    VALID_SITE_IDS,
    "2026-12-27"
  );

  assert.equal(res.ok, true);
  // Gold date & flag strictly locked, note updated & sanitized
  assert.equal(res.visits["jyo-1"].verifiedByGps, true);
  assert.equal(res.visits["jyo-1"].visitedAt, "2026-11-10T00:00:00.000Z");
  assert.equal(res.visits["jyo-1"].note, "Updated note");

  // Silver visit editable date/note, NEVER upgraded to Gold via progress route
  assert.equal(res.visits["jyo-2"].verifiedByGps, false);
  assert.equal(res.visits["jyo-2"].visitedAt, "2022-08-05T00:00:00.000Z");
  assert.equal(res.visits["jyo-2"].note, "Past visit");

  // Attempted spoofed Gold creation rejected silently
  assert.equal(res.visits["jyo-3"], undefined);

  // Legitimate new Silver visit accepted
  assert.equal(res.visits["jyo-4"].verifiedByGps, false);
  assert.equal(res.visits["jyo-4"].visitedAt, "2021-02-14T00:00:00.000Z");
  assert.equal(res.visits["jyo-4"].note, "Silver OK");

  // Unknown site skipped
  assert.equal(res.visits["fake-999"], undefined);

  // Oversized payload rejected
  const huge = {};
  for (let i = 0; i <= MAX_INCOMING_VISIT_KEYS; i++) huge[`k-${i}`] = {};
  const tooBig = applyProgressVisitUpdates({}, huge, VALID_SITE_IDS, "2026-12-27");
  assert.equal(tooBig.ok, false);
  assert.equal(tooBig.status, 400);
});
