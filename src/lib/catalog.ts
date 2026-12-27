import { CANONICAL_PLACE_ID_MAP, getCanonicalPlaceId } from "@/data/canonicalPlaces";
import { CIRCUIT_HERITAGE, type CircuitHeritageInfo } from "@/data/heritage";
import { ALL_SITES, PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import type {
  CoordinateConfidence,
  EditorialStatus,
  EntityType,
  PilgrimageGroup,
  SacredSite,
  SourceReference,
} from "@/types/pilgrimage";

const GROUP_DEFAULT_ENTITY_TYPE: Record<string, EntityType> = {
  "sapta-puri": "city",
  "kumbh-mela": "city",
  "pancha-prayag": "tirtha",
  "pancha-sarovar": "lake",
  "sapta-sindhu": "river",
  "pancha-kailash": "mountain",
};

const SITE_ENTITY_OVERRIDES: Record<string, EntityType> = {
  "krs-4": "mountain", // Govardhan Hill
  "krs-7": "lake", // Brahma Sarovar
  "brh-7": "lake",
  "ram-9": "route_waypoint", // Dhanushkodi / Ram Setu
  "ppx-274": "mountain", // Indraneela Parvatham
  "ppx-276": "mountain", // Mount Kailash
  "sp-manasa": "lake", // Manasarovar Shakti Peeth
};

const SITE_EDITORIAL_OVERRIDES: Record<string, EditorialStatus> = {
  "ppx-274": "disputed",
  "jyo-9": "disputed",
  "jyo-10": "disputed",
  "jyo-6": "disputed",
  "ddx-102": "reviewed",
  "ppx-67": "reviewed",
  "ppx-45": "reviewed",
};

const SITE_COORD_CONFIDENCE_OVERRIDES: Record<string, CoordinateConfidence> = {
  "ppx-274": "approximate",
  "ppx-16": "approximate",
  "ppx-70": "approximate",
  "ppx-45": "approximate",
  "ppx-67": "approximate",
  "ddx-102": "approximate",
  "abh-2": "verified_complex",
  "abh-6": "verified_complex",
  "ppx-108": "verified_complex",
  "ppx-130": "verified_complex",
  "ppx-121": "verified_complex",
  "ppx-149": "verified_complex",
  "ppx-153": "verified_complex",
  "ppx-162": "verified_complex",
  "nnr-1": "verified_complex",
  "nnr-2": "verified_complex",
  "nnr-3": "verified_complex",
  "nnr-4": "verified_complex",
  "nnr-5": "verified_complex",
  "nnr-6": "verified_complex",
  "nnr-7": "verified_complex",
  "nnr-8": "verified_complex",
  "nnr-9": "verified_complex",
};

export interface CatalogSite extends SacredSite {
  groupId: string;
  groupTitle: string;
  groupImage: string;
  canonicalPlaceId: string;
  resolvedEntityType: EntityType;
  resolvedEditorialStatus: EditorialStatus;
  resolvedCoordinateConfidence: CoordinateConfidence;
  resolvedSources: SourceReference[];
  sourceScope: "site" | "circuit" | "none";
}

export function inferSiteEntityType(groupId: string, site: SacredSite): EntityType {
  if (site.entityType) return site.entityType;
  if (SITE_ENTITY_OVERRIDES[site.id]) return SITE_ENTITY_OVERRIDES[site.id];
  if (GROUP_DEFAULT_ENTITY_TYPE[groupId]) return GROUP_DEFAULT_ENTITY_TYPE[groupId];
  if (/sarovar|lake/i.test(site.name)) return "lake";
  if (/hill|parvatham|kailash/i.test(site.name)) return "mountain";
  if (/setu|dhanushkodi/i.test(site.name)) return "route_waypoint";
  return "temple";
}

export function getEntityTypeLabel(type: EntityType): string {
  switch (type) {
    case "city":
      return "Sacred City";
    case "river":
      return "Sacred River";
    case "lake":
      return "Sacred Lake";
    case "tirtha":
      return "River Confluence / Tirtha";
    case "mountain":
      return "Sacred Peak / Hill";
    case "route_waypoint":
      return "Pilgrimage Waypoint";
    case "matha":
      return "Matha";
    case "gurudwara":
      return "Gurudwara";
    case "stupa":
      return "Stupa";
    case "monastery":
      return "Monastery";
    default:
      return "Temple";
  }
}

export const ALL_CATALOG_SITES: CatalogSite[] = ALL_SITES.map((s) => {
  const siteSources = s.sources && s.sources.length > 0 ? s.sources : null;
  const circuitSources = CIRCUIT_HERITAGE[s.groupId]?.sources ?? [];
  return {
    ...s,
    canonicalPlaceId: getCanonicalPlaceId(s.id),
    resolvedEntityType: inferSiteEntityType(s.groupId, s),
    resolvedEditorialStatus: s.editorialStatus ?? SITE_EDITORIAL_OVERRIDES[s.id] ?? "draft",
    resolvedCoordinateConfidence:
      s.coordinateConfidence ?? SITE_COORD_CONFIDENCE_OVERRIDES[s.id] ?? "approximate",
    resolvedSources: siteSources ?? circuitSources,
    sourceScope: siteSources ? "site" : circuitSources.length > 0 ? "circuit" : "none",
  };
});

export const CANONICAL_UNIQUE_PLACE_COUNT = new Set(
  ALL_CATALOG_SITES.map((s) => s.canonicalPlaceId)
).size;

/**
 * Counts unique canonical places visited (never double-counts Kedarnath, Badrinath,
 * Rameswaram, Dwarka, etc. when present in multiple circuits).
 */
export function countUniqueCanonicalVisited(visitIds: Iterable<string>): {
  totalUnique: number;
  byGroupAliasCount: number;
} {
  const seen = new Set<string>();
  let totalRaw = 0;
  for (const id of visitIds) {
    totalRaw += 1;
    seen.add(getCanonicalPlaceId(id));
  }
  return { totalUnique: seen.size, byGroupAliasCount: totalRaw };
}

/**
 * Returns all circuits containing the same real-world canonical place.
 */
export function getRelatedCircuitsForSite(siteId: string): PilgrimageGroup[] {
  const canonical = getCanonicalPlaceId(siteId);
  const matchingIds = new Set(
    Object.entries(CANONICAL_PLACE_ID_MAP)
      .filter(([, c]) => c === canonical)
      .map(([id]) => id)
  );
  matchingIds.add(siteId);
  return PILGRIMAGE_GROUPS.filter((g) => g.sites.some((s) => matchingIds.has(s.id)));
}

export function getCircuitHeritage(groupId: string): CircuitHeritageInfo | null {
  return CIRCUIT_HERITAGE[groupId] ?? null;
}

/**
 * Global search across canonical names, alternate names, deity, circuit, city,
 * district, state, country, and entity type.
 */
export function searchCatalogSites(params: {
  query?: string;
  entityType?: "all" | EntityType;
  editorialStatus?: "all" | EditorialStatus;
  deityCategory?: string;
  limit?: number;
}): CatalogSite[] {
  const q = (params.query ?? "").trim().toLowerCase();
  const limit = params.limit ?? 60;

  const filtered = ALL_CATALOG_SITES.filter((s) => {
    if (params.entityType && params.entityType !== "all" && s.resolvedEntityType !== params.entityType) {
      return false;
    }
    if (
      params.editorialStatus &&
      params.editorialStatus !== "all" &&
      s.resolvedEditorialStatus !== params.editorialStatus
    ) {
      return false;
    }
    if (
      params.deityCategory &&
      params.deityCategory !== "all" &&
      s.deityCategory !== params.deityCategory
    ) {
      return false;
    }
    if (!q) return true;
    const altMatch = s.alternateNames?.some((a) => a.toLowerCase().includes(q)) ?? false;
    return (
      s.name.toLowerCase().includes(q) ||
      altMatch ||
      s.deity.toLowerCase().includes(q) ||
      s.groupTitle.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q) ||
      s.state.toLowerCase().includes(q) ||
      s.country.toLowerCase().includes(q) ||
      getEntityTypeLabel(s.resolvedEntityType).toLowerCase().includes(q)
    );
  });

  // Rank exact prefix name matches first
  if (q) {
    filtered.sort((a, b) => {
      const aStarts = a.name.toLowerCase().startsWith(q) ? 0 : 1;
      const bStarts = b.name.toLowerCase().startsWith(q) ? 0 : 1;
      return aStarts - bStarts;
    });
  }

  return filtered.slice(0, limit);
}
