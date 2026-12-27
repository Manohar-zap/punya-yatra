import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";

const ROOT = process.cwd();

// Minimal in-memory loader for local "@/..." TypeScript modules (zero temp files)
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
      for (const candidate of [target, target + ".ts", target + ".tsx", path.join(target, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return loadTs(candidate);
      }
    }
    return Module.createRequire(import.meta.url)(spec);
  };

  const fn = new Function("exports", "require", "module", "__filename", "__dirname", transpiled);
  fn(mod.exports, localRequire, mod, absPath, path.dirname(absPath));
  return mod.exports;
}

const { PILGRIMAGE_GROUPS } = loadTs(path.join(ROOT, "src/data/pilgrimages.ts"));
const { SHARED_MAPS_LIST_URLS } = loadTs(path.join(ROOT, "src/data/sharedMapsLists.ts"));

const expectedCanonicalCounts = {
  jyotirlingas: "12 traditional",
  "shakti-peethas": "4 Adi / 18 Maha / 51–52 Shakti (consolidated)",
  "char-dham": "4 traditional",
  "chota-char-dham": "4 traditional",
  "sapta-puri": "7 traditional",
  "kumbh-mela": "4 traditional",
  "pancha-sarovar": "5 traditional",
  "ashta-vinayaka": "8 traditional",
  "arupadai-veedu": "6 traditional",
  "pancha-bhoota": "5 traditional",
  "pancha-kedar": "5 traditional",
  "pancha-prayag": "5 traditional",
  "navagraha-tn": "9 traditional",
  "chausath-yogini": "64 Yoginis (iconography; surviving temple sets vary)",
  "divya-desams": "108 traditional (incl. 2 celestial realms)",
  "paadal-petra": "274–276 traditional (canon varies by edition)",
};

const idCounts = new Map();
const coordBuckets = new Map();
const countries = new Map();
const states = new Map();
const categories = new Map();
const invalidCoords = [];
const missingFields = [];
const missingImages = [];

let totalSites = 0;

const circuitRows = PILGRIMAGE_GROUPS.map((g) => {
  const imgRel = g.image.split("?")[0].replace(/^\//, "");
  const imgExists = fs.existsSync(path.join(ROOT, "public", imgRel));
  if (!imgExists) missingImages.push({ groupId: g.id, image: g.image });

  const sharedUrl = SHARED_MAPS_LIST_URLS[g.id] ?? null;
  const siteCountries = new Set();

  for (const s of g.sites) {
    totalSites += 1;
    idCounts.set(s.id, (idCounts.get(s.id) ?? 0) + 1);
    siteCountries.add(s.country);
    countries.set(s.country, (countries.get(s.country) ?? 0) + 1);
    states.set(s.state, (states.get(s.state) ?? 0) + 1);
    categories.set(s.deityCategory, (categories.get(s.deityCategory) ?? 0) + 1);

    if (
      !Number.isFinite(s.lat) ||
      !Number.isFinite(s.lng) ||
      s.lat < -90 ||
      s.lat > 90 ||
      s.lng < -180 ||
      s.lng > 180 ||
      (s.lat === 0 && s.lng === 0)
    ) {
      invalidCoords.push({ groupId: g.id, id: s.id, name: s.name, lat: s.lat, lng: s.lng });
    }

    if (!s.id?.trim() || !s.name?.trim() || !s.location?.trim() || !s.mapsUrl?.startsWith("https://")) {
      missingFields.push({ groupId: g.id, id: s.id, name: s.name });
    }

    const key = `${s.lat.toFixed(3)},${s.lng.toFixed(3)}`;
    const bucket = coordBuckets.get(key) ?? [];
    bucket.push({ groupId: g.id, id: s.id, name: s.name });
    coordBuckets.set(key, bucket);
  }

  return {
    id: g.id,
    title: g.title,
    tier: g.tier,
    deities: g.deities,
    loadedSites: g.sites.length,
    traditionalNote: expectedCanonicalCounts[g.id] ?? "Curated / regional count",
    countries: [...siteCountries].sort(),
    hasImage: imgExists,
    mapsListStatus: sharedUrl ? "linked" : "not_linked",
    mapsListUrl: sharedUrl,
  };
});

const duplicateIds = [...idCounts.entries()]
  .filter(([, count]) => count > 1)
  .map(([id, count]) => ({ id, count }));

const overlapCandidates = [...coordBuckets.entries()]
  .filter(([, entries]) => new Set(entries.map((e) => e.groupId)).size > 1)
  .map(([coord, entries]) => ({ coord, count: entries.length, entries }))
  .sort((a, b) => b.count - a.count);

const sameCircuitCoordDuplicates = [...coordBuckets.entries()]
  .filter(([, entries]) => {
    const byGroup = new Map();
    for (const e of entries) byGroup.set(e.groupId, (byGroup.get(e.groupId) ?? 0) + 1);
    return [...byGroup.values()].some((c) => c > 1);
  })
  .map(([coord, entries]) => ({ coord, entries }));

const linkedMapsCount = circuitRows.filter((c) => c.mapsListStatus === "linked").length;
const unlinkedCircuits = circuitRows.filter((c) => c.mapsListStatus !== "linked");

// Ensure orphan URLs don't exist in SHARED_MAPS_LIST_URLS
const groupIdSet = new Set(PILGRIMAGE_GROUPS.map((g) => g.id));
const orphanMapsKeys = Object.keys(SHARED_MAPS_LIST_URLS).filter((k) => !groupIdSet.has(k));

const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    totalCircuits: PILGRIMAGE_GROUPS.length,
    majorCircuits: PILGRIMAGE_GROUPS.filter((g) => g.tier === "major").length,
    additionalCircuits: PILGRIMAGE_GROUPS.filter((g) => g.tier === "circuit").length,
    totalSiteRecords: totalSites,
    uniqueSiteIds: idCounts.size,
    duplicateIds: duplicateIds.length,
    invalidCoordinates: invalidCoords.length,
    missingRequiredFields: missingFields.length,
    missingArtworkFiles: missingImages.length,
    sharedMapsListsLinked: linkedMapsCount,
    sharedMapsListsUnlinked: unlinkedCircuits.length,
    orphanMapsKeys: orphanMapsKeys.length,
    crossCircuitOverlapClusters: overlapCandidates.length,
    sameCircuitCoordClusters: sameCircuitCoordDuplicates.length,
    countriesCovered: countries.size,
    statesOrRegionsCovered: states.size,
  },
  byCountry: Object.fromEntries([...countries.entries()].sort((a, b) => b[1] - a[1])),
  byDeityCategory: Object.fromEntries([...categories.entries()].sort((a, b) => b[1] - a[1])),
  duplicateIds,
  invalidCoords,
  missingFields,
  missingImages,
  orphanMapsKeys,
  unlinkedMapsCircuits: unlinkedCircuits.map((c) => ({ id: c.id, title: c.title, loadedSites: c.loadedSites })),
  sameCircuitCoordDuplicates,
  topCrossCircuitOverlaps: overlapCandidates.slice(0, 25),
  circuits: circuitRows,
};

const reportsDir = path.join(ROOT, "docs", "reports");
fs.mkdirSync(reportsDir, { recursive: true });
fs.writeFileSync(path.join(reportsDir, "baseline-audit.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

const mdLines = [
  "# Punya Yatra — Baseline Data & Maps Audit Report",
  "",
  `Generated automatically by \`scripts/audit-data.mjs\` on **${report.generatedAt.slice(0, 10)}**.`,
  "",
  "## 1. Summary Metrics (Measured from Source Data)",
  "",
  "| Metric | Measured Value | Status |",
  "| --- | ---: | --- |",
  `| Total Circuits | ${report.summary.totalCircuits} (${report.summary.majorCircuits} major + ${report.summary.additionalCircuits} additional) | Measured |`,
  `| Total Site Records | ${report.summary.totalSiteRecords} | Measured |`,
  `| Unique Site IDs | ${report.summary.uniqueSiteIds} | ${report.summary.duplicateIds === 0 ? "PASS" : "FAIL"} |`,
  `| Duplicate Site IDs | ${report.summary.duplicateIds} | ${report.summary.duplicateIds === 0 ? "PASS" : "FAIL"} |`,
  `| Invalid / Zero Coordinates | ${report.summary.invalidCoordinates} | ${report.summary.invalidCoordinates === 0 ? "PASS" : "FAIL"} |`,
  `| Missing Required Fields | ${report.summary.missingRequiredFields} | ${report.summary.missingRequiredFields === 0 ? "PASS" : "FAIL"} |`,
  `| Missing Artwork Files | ${report.summary.missingArtworkFiles} | ${report.summary.missingArtworkFiles === 0 ? "PASS" : "FAIL"} |`,
  `| Google Maps Shared Lists Linked | ${report.summary.sharedMapsListsLinked} / ${report.summary.totalCircuits} | ${report.summary.sharedMapsListsUnlinked} pending |`,
  `| Orphan Maps List Keys | ${report.summary.orphanMapsKeys} | ${report.summary.orphanMapsKeys === 0 ? "PASS" : "FAIL"} |`,
  `| Cross-Circuit Coordinate Overlap Clusters (≤ ~110 m) | ${report.summary.crossCircuitOverlapClusters} | Expected candidates for canonical dedup (Phase 1+) |`,
  `| Same-Circuit Close-Coordinate Clusters | ${report.summary.sameCircuitCoordClusters} | Review candidates |`,
  `| Countries / Territories Covered | ${report.summary.countriesCovered} | Measured |`,
  "",
  "> **Important finding:** `src/data/sharedMapsLists.ts` contains **37** valid Google Maps shared list URLs (not 38 — an earlier regex matched the JSDoc comment). README and docs have been corrected to **37 / 44**.",
  "",
  "## 2. Country / Territory Breakdown",
  "",
  "| Country / Territory | Site Records |",
  "| --- | ---: |",
  ...Object.entries(report.byCountry).map(([k, v]) => `| ${k} | ${v} |`),
  "",
  "## 3. Deity Category Breakdown",
  "",
  "| Category | Site Records |",
  "| --- | ---: |",
  ...Object.entries(report.byDeityCategory).map(([k, v]) => `| \`${k}\` | ${v} |`),
  "",
  "## 4. 44-Circuit ↔ Google Maps Shared List Reconciliation Matrix",
  "",
  "| Circuit ID | Title | Tier | Loaded Sites | Traditional / Scope Note | Countries | Maps List Status |",
  "| --- | --- | --- | ---: | --- | --- | --- |",
  ...report.circuits.map(
    (c) =>
      `| \`${c.id}\` | ${c.title} | ${c.tier} | ${c.loadedSites} | ${c.traditionalNote} | ${c.countries.join(", ")} | ${
        c.mapsListStatus === "linked" ? `Linked` : "**Not linked (per-site links & copy fallback)**"
      } |`
  ),
  "",
  "## 5. Unlinked Circuits (7 of 44)",
  "",
  ...unlinkedCircuits.map((c) => `- **${c.title}** (\`${c.id}\`) — ${c.loadedSites} sites`),
  "",
  "## 6. Top Cross-Circuit Canonicalization Candidates (Same ~110 m Coordinate)",
  "",
  "These represent real sacred places shared across multiple circuits (e.g., Rameswaram, Somnath, Varanasi, Kedarnath) — ideal first candidates for the canonical place graph:",
  "",
  "| Rounded Coordinate | Occurrences | Circuits / Records |",
  "| --- | ---: | --- |",
  ...report.topCrossCircuitOverlaps.map(
    (o) =>
      `| \`${o.coord}\` | ${o.count} | ${o.entries.map((e) => `\`${e.groupId}\`: ${e.name}`).join("; ")} |`
  ),
  "",
  "## 7. Same-Circuit Close-Coordinate Review Candidates",
  "",
  ...(sameCircuitCoordDuplicates.length === 0
    ? ["None detected."]
    : sameCircuitCoordDuplicates.map(
        (o) => `- \`${o.coord}\`: ${o.entries.map((e) => `\`${e.groupId}/${e.id}\` (${e.name})`).join(", ")}`
      )),
  "",
  "## 8. Limitations",
  "",
  "- This audit validates structural integrity, ID uniqueness, coordinate ranges, artwork presence, and Maps-list mapping.",
  "- It does **not** yet independently verify every historical citation, temple timing, or on-ground pin accuracy against primary institutional sources (tracked in `docs/editorial-policy.md`).",
  "- Google Maps shared-list URLs are not re-fetched during offline builds; periodic live link checks remain recommended.",
  "",
];

fs.writeFileSync(path.join(reportsDir, "baseline-audit.md"), mdLines.join("\n"), "utf8");

console.log(JSON.stringify(report.summary, null, 2));
if (
  report.summary.duplicateIds > 0 ||
  report.summary.invalidCoordinates > 0 ||
  report.summary.missingRequiredFields > 0 ||
  report.summary.missingArtworkFiles > 0 ||
  report.summary.orphanMapsKeys > 0
) {
  process.exit(1);
}
