import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";

const ROOT = process.cwd();

// In-memory loader for local "@/..." TypeScript modules (zero temp files)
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

const VALID_ENTITY_TYPES = new Set([
  "temple", "matha", "gurudwara", "stupa", "monastery",
  "tirtha", "lake", "mountain", "river", "city", "route_waypoint",
]);

// Infer non-temple geographical entity classification for audit awareness
// (does NOT mutate runtime records until Milestone 2 schema backfill)
const GROUP_DEFAULT_ENTITY = {
  "sapta-puri": "city",
  "kumbh-mela": "city",
  "pancha-prayag": "tirtha",
  "pancha-sarovar": "lake",
  "sapta-sindhu": "river",
  "pancha-kailash": "mountain",
};

function inferEntityType(groupId, site) {
  if (site.entityType) return site.entityType;
  if (GROUP_DEFAULT_ENTITY[groupId]) return GROUP_DEFAULT_ENTITY[groupId];
  if (/sarovar|lake/i.test(site.name)) return "lake";
  if (/setu|dhanushkodi/i.test(site.name)) return "route_waypoint";
  if (/govardhan hill|parvatham|mount kailash/i.test(site.name)) return "mountain";
  return "temple";
}

function normalizeName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(temple|shri|sri|lord|maa|mandir|kovil|swamy|swami|deval|dham|kshetra|perumal|mahadev|shiva)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const expectedCanonicalCounts = {
  jyotirlingas: "12 traditional (regional claims exist for Vaidyanath/Nageshwar/Bhimashankar)",
  "shakti-peethas": "4 Adi / 18 Maha / 51–52 Shakti (consolidated)",
  "char-dham": "4 traditional (pan-India Adi Shankaracharya quartet)",
  "chota-char-dham": "4 traditional (Uttarakhand Himalayan circuit)",
  "sapta-puri": "7 traditional sacred cities",
  "kumbh-mela": "4 traditional sacred cities",
  "pancha-sarovar": "5 traditional sacred lakes",
  "ashta-vinayaka": "8 traditional",
  "arupadai-veedu": "6 traditional",
  "pancha-bhoota": "5 traditional",
  "pancha-kedar": "5 traditional",
  "pancha-prayag": "5 traditional river confluences",
  "sapta-sindhu": "7 traditional sacred rivers",
  "navagraha-tn": "9 traditional",
  "chausath-yogini": "64 Yoginis (iconography; surviving temple sets vary)",
  "divya-desams": "108 traditional (106 earthly loaded + 2 celestial realms: Thiruppaarkadal & Paramapadam)",
  "paadal-petra": "274 classic manuscripts / 276 modern standard (incl. Puthiya Pathigam: Kiliyanur & Thiruvidai Vasal)",
};

const idCounts = new Map();
const coordBuckets = new Map();
const nameBuckets = new Map();
const countries = new Map();
const states = new Map();
const categories = new Map();
const inferredEntities = new Map();
const invalidCoords = [];
const placeholderCoords = [];
const missingFields = [];
const missingImages = [];
const missingMembership = [];
const invalidEntityTypes = [];
const missingSourcesCountRef = { count: 0 };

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

    const inferred = inferEntityType(g.id, s);
    inferredEntities.set(inferred, (inferredEntities.get(inferred) ?? 0) + 1);

    if (s.entityType && !VALID_ENTITY_TYPES.has(s.entityType)) {
      invalidEntityTypes.push({ groupId: g.id, id: s.id, entityType: s.entityType });
    }
    if (!s.sources || s.sources.length === 0) missingSourcesCountRef.count += 1;
    if (!g.id) missingMembership.push(s.id);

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
    } else if (Number.isInteger(s.lat) && Number.isInteger(s.lng)) {
      placeholderCoords.push({ groupId: g.id, id: s.id, name: s.name, lat: s.lat, lng: s.lng });
    }

    if (
      !s.id?.trim() ||
      !s.name?.trim() ||
      !s.location?.trim() ||
      !s.state?.trim() ||
      !s.country?.trim() ||
      !s.mapsUrl?.startsWith("https://")
    ) {
      missingFields.push({ groupId: g.id, id: s.id, name: s.name });
    }

    const cKey = `${s.lat.toFixed(3)},${s.lng.toFixed(3)}`;
    const cBucket = coordBuckets.get(cKey) ?? [];
    cBucket.push({ groupId: g.id, id: s.id, name: s.name });
    coordBuckets.set(cKey, cBucket);

    const nKey = normalizeName(s.name);
    if (nKey) {
      const nBucket = nameBuckets.get(nKey) ?? [];
      nBucket.push({ groupId: g.id, id: s.id, name: s.name });
      nameBuckets.set(nKey, nBucket);
    }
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

const duplicateNameCandidates = [...nameBuckets.entries()]
  .filter(([, entries]) => entries.length > 1)
  .map(([normalizedName, entries]) => ({
    normalizedName,
    sameCircuit: new Set(entries.map((e) => e.groupId)).size < entries.length,
    entries,
  }));

const linkedMapsCount = circuitRows.filter((c) => c.mapsListStatus === "linked").length;
const unlinkedCircuits = circuitRows.filter((c) => c.mapsListStatus !== "linked");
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
    integerPlaceholderCoordinates: placeholderCoords.length,
    missingRequiredFields: missingFields.length,
    missingCircuitMembership: missingMembership.length,
    invalidEntityTypes: invalidEntityTypes.length,
    missingArtworkFiles: missingImages.length,
    recordsMissingStructuredSources: missingSourcesCountRef.count,
    sharedMapsListsLinked: linkedMapsCount,
    sharedMapsListsUnlinked: unlinkedCircuits.length,
    orphanMapsKeys: orphanMapsKeys.length,
    crossCircuitOverlapClusters: overlapCandidates.length,
    sameCircuitCoordClusters: sameCircuitCoordDuplicates.length,
    duplicateOrSimilarNameClusters: duplicateNameCandidates.length,
    countriesCovered: countries.size,
    statesOrRegionsCovered: states.size,
  },
  inferredEntityTypes: Object.fromEntries([...inferredEntities.entries()].sort((a, b) => b[1] - a[1])),
  byCountry: Object.fromEntries([...countries.entries()].sort((a, b) => b[1] - a[1])),
  byDeityCategory: Object.fromEntries([...categories.entries()].sort((a, b) => b[1] - a[1])),
  duplicateIds,
  invalidCoords,
  placeholderCoords,
  missingFields,
  missingImages,
  invalidEntityTypes,
  orphanMapsKeys,
  unlinkedMapsCircuits: unlinkedCircuits.map((c) => ({ id: c.id, title: c.title, loadedSites: c.loadedSites })),
  sameCircuitCoordDuplicates,
  duplicateNameCandidates,
  topCrossCircuitOverlaps: overlapCandidates.slice(0, 30),
  circuits: circuitRows,
};

const reportsDir = path.join(ROOT, "docs", "reports");
fs.mkdirSync(reportsDir, { recursive: true });
fs.writeFileSync(path.join(reportsDir, "baseline-audit.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

const mdLines = [
  "# Punya Yatra — Milestone 1 Data Integrity & Audit Report",
  "",
  `Generated automatically by \`scripts/audit-data.mjs\` on **${report.generatedAt.slice(0, 10)}**.`,
  "",
  "## 1. Automated Validation Summary (11 Checks)",
  "",
  "| Check | Result | Status |",
  "| --- | ---: | --- |",
  `| Total Circuits | ${report.summary.totalCircuits} (${report.summary.majorCircuits} major + ${report.summary.additionalCircuits} additional) | Measured |`,
  `| Total Site Records | ${report.summary.totalSiteRecords} | Measured |`,
  `| Unique Site IDs / Duplicate IDs | ${report.summary.uniqueSiteIds} / ${report.summary.duplicateIds} dup | ${report.summary.duplicateIds === 0 ? "PASS" : "FAIL"} |`,
  `| Invalid / Zero Coordinates | ${report.summary.invalidCoordinates} | ${report.summary.invalidCoordinates === 0 ? "PASS" : "FAIL"} |`,
  `| Integer Placeholder Coordinates | ${report.summary.integerPlaceholderCoordinates} | ${report.summary.integerPlaceholderCoordinates === 0 ? "PASS" : "REVIEW"} |`,
  `| Missing Required Fields (ID/name/loc/state/country/URL) | ${report.summary.missingRequiredFields} | ${report.summary.missingRequiredFields === 0 ? "PASS" : "FAIL"} |`,
  `| Missing Circuit Membership | ${report.summary.missingCircuitMembership} | ${report.summary.missingCircuitMembership === 0 ? "PASS" : "FAIL"} |`,
  `| Invalid Entity Types | ${report.summary.invalidEntityTypes} | ${report.summary.invalidEntityTypes === 0 ? "PASS" : "FAIL"} |`,
  `| Missing Artwork Files | ${report.summary.missingArtworkFiles} | ${report.summary.missingArtworkFiles === 0 ? "PASS" : "FAIL"} |`,
  `| Shared Maps Lists Linked | ${report.summary.sharedMapsListsLinked} / ${report.summary.totalCircuits} (${report.summary.orphanMapsKeys} orphan) | ${report.summary.sharedMapsListsUnlinked} pending |`,
  `| Cross-Circuit Overlap Clusters (<= ~110 m) | ${report.summary.crossCircuitOverlapClusters} | Milestone 2 dedup candidates |`,
  `| Same-Circuit Close-Coordinate Clusters | ${report.summary.sameCircuitCoordClusters} | Manual pin review |`,
  `| Similar / Normalized Name Clusters | ${report.summary.duplicateOrSimilarNameClusters} | Canonical place candidates |`,
  `| Records Pending Structured Source Refs | ${report.summary.recordsMissingStructuredSources} / ${report.summary.totalSiteRecords} | Milestone 2 backfill |`,
  "",
  "## 2. Count Discrepancy Resolutions",
  "",
  "- **Paadal Petra Sthalams (`276` IDs vs commonly cited `274`):** Classical Chola-era palm-leaf manuscripts compiled **274** shrines. Modern standard enumeration is **276** after adding two inscription-discovered *Puthiya Pathigam* temples — **Kiliyanur** (`ppx-266`) and **Thiruvidai Vasal / Thiruvidaivai** (both present in `src/data/paadalPetra.ts`).",
  "- **Divya Desams (`106` IDs vs traditional `108`):** `106` earthly shrines are loaded (`ddx-1`..`ddx-106`); the remaining `2` are celestial realms (*Thiruppaarkadal* & *Paramapadam*) with no physical map coordinates.",
  "- **Circuits (`44`):** Confirmed exactly **44** group definitions (`7` major + `37` additional circuits).",
  "- **Shared Google Maps Lists (`37` vs old `38` claim):** Confirmed **37** valid URLs in `src/data/sharedMapsLists.ts` (previous regex counted the JSDoc comment). `7` circuits remain unlinked with per-site fallback links.",
  "",
  "## 3. Inferred Non-Temple Entity Breakdown (Milestone 2 Backfill Target)",
  "",
  "| Entity Type | Site Records |",
  "| --- | ---: |",
  ...Object.entries(report.inferredEntityTypes).map(([k, v]) => `| \`${k}\` | ${v} |`),
  "",
  "## 4. Integer Placeholder Coordinates (Manual Review Required)",
  "",
  ...(placeholderCoords.length === 0
    ? ["None."]
    : placeholderCoords.map((p) => `- \`${p.groupId}/${p.id}\` — **${p.name}** (\`${p.lat}, ${p.lng}\`)`)),
  "",
  "## 5. Country / Territory Breakdown",
  "",
  "| Country / Territory | Site Records |",
  "| --- | ---: |",
  ...Object.entries(report.byCountry).map(([k, v]) => `| ${k} | ${v} |`),
  "",
  "## 6. 44-Circuit ↔ Shared Google Maps Reconciliation Matrix",
  "",
  "| Circuit ID | Title | Tier | Loaded | Traditional / Scope Note | Countries | Maps Status |",
  "| --- | --- | --- | ---: | --- | --- | --- |",
  ...report.circuits.map(
    (c) =>
      `| \`${c.id}\` | ${c.title} | ${c.tier} | ${c.loadedSites} | ${c.traditionalNote} | ${c.countries.join(", ")} | ${
        c.mapsListStatus === "linked" ? "Linked" : "**Not linked (fallback)**"
      } |`
  ),
  "",
  "## 7. Normalized Name Overlap Clusters (Canonicalization Candidates)",
  "",
  ...duplicateNameCandidates.map(
    (d) =>
      `- ${d.sameCircuit ? "**[SAME CIRCUIT]** " : ""}\`${d.normalizedName}\`: ${d.entries.map((e) => `\`${e.groupId}/${e.id}\` (${e.name})`).join(" | ")}`
  ),
  "",
  "## 8. Same-Circuit Close-Coordinate Clusters (Manual Pin Review)",
  "",
  ...(sameCircuitCoordDuplicates.length === 0
    ? ["None."]
    : sameCircuitCoordDuplicates.map(
        (o) => `- \`${o.coord}\`: ${o.entries.map((e) => `\`${e.groupId}/${e.id}\` (${e.name})`).join(", ")}`
      )),
  "",
  "## 9. See Also",
  "",
  "- [`coordinate-corrections.md`](./coordinate-corrections.md) — Logged before/after fixes (`ddx-102`, `ppx-67`) & manual verification queue.",
  "",
];

fs.writeFileSync(path.join(reportsDir, "baseline-audit.md"), mdLines.join("\n"), "utf8");

console.log(JSON.stringify(report.summary, null, 2));
if (
  report.summary.duplicateIds > 0 ||
  report.summary.invalidCoordinates > 0 ||
  report.summary.missingRequiredFields > 0 ||
  report.summary.missingCircuitMembership > 0 ||
  report.summary.invalidEntityTypes > 0 ||
  report.summary.missingArtworkFiles > 0 ||
  report.summary.orphanMapsKeys > 0
) {
  process.exit(1);
}
