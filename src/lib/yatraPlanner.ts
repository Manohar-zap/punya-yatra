import { isInternationalDestination } from "@/data/canonicalPlaces";
import { haversineKm } from "@/lib/geo";
import type { CatalogSite } from "@/lib/catalog";

export interface SavedYatraPlan {
  id: string;
  name: string;
  startLabel: string;
  startLat: number;
  startLng: number;
  days: number;
  siteIds: string[]; // ordered canonical-deduplicated site IDs
  createdAt: string;
  updatedAt: string;
}

export interface PlannedStop {
  site: CatalogSite;
  order: number;
  legStraightLineKm: number; // straight-line Haversine from previous stop / start
  cumulativeStraightLineKm: number;
  isInternational: boolean;
}

export interface PlanSummary {
  stops: PlannedStop[];
  totalStraightLineKm: number;
  hasInternationalStops: boolean;
  internationalCountries: string[];
  estimatedStopsPerDay: number;
}

const PLANS_STORAGE_KEY = "punya-yatra:saved-plans:v1";

/**
 * Deduplicates site selections by canonicalPlaceId while preserving order.
 */
export function deduplicateSitesByCanonical(sites: CatalogSite[]): CatalogSite[] {
  const seen = new Set<string>();
  const out: CatalogSite[] = [];
  for (const s of sites) {
    if (seen.has(s.canonicalPlaceId)) continue;
    seen.add(s.canonicalPlaceId);
    out.push(s);
  }
  return out;
}

/**
 * Orders destinations by greedy nearest-neighbor STRAIGHT-LINE distance.
 * Explicitly NOT an optimized road route or travel-time estimate.
 */
export function orderStopsNearestStraightLine(
  sites: CatalogSite[],
  startLat: number,
  startLng: number
): CatalogSite[] {
  const unique = deduplicateSitesByCanonical(sites);
  const domestic = unique.filter((s) => !isInternationalDestination(s.country));
  const intl = unique.filter((s) => isInternationalDestination(s.country));

  const sortGroup = (pool: CatalogSite[], curLat: number, curLng: number): CatalogSite[] => {
    const remaining = [...pool];
    const ordered: CatalogSite[] = [];
    let lat = curLat;
    let lng = curLng;
    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = haversineKm(lat, lng, remaining[i].lat, remaining[i].lng);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const next = remaining.splice(bestIdx, 1)[0];
      ordered.push(next);
      lat = next.lat;
      lng = next.lng;
    }
    return ordered;
  };

  // Group domestic stops first, then keep international destinations grouped separately
  const orderedDomestic = sortGroup(domestic, startLat, startLng);
  const lastDom = orderedDomestic[orderedDomestic.length - 1];
  const orderedIntl = sortGroup(
    intl,
    lastDom ? lastDom.lat : startLat,
    lastDom ? lastDom.lng : startLng
  );

  return [...orderedDomestic, ...orderedIntl];
}

export function computePlanSummary(
  orderedSites: CatalogSite[],
  startLat: number,
  startLng: number,
  days: number
): PlanSummary {
  const unique = deduplicateSitesByCanonical(orderedSites);
  let prevLat = startLat;
  let prevLng = startLng;
  let cumulative = 0;
  const intlSet = new Set<string>();

  const stops: PlannedStop[] = unique.map((site, idx) => {
    const leg = haversineKm(prevLat, prevLng, site.lat, site.lng);
    cumulative += leg;
    prevLat = site.lat;
    prevLng = site.lng;
    const isIntl = isInternationalDestination(site.country);
    if (isIntl) intlSet.add(site.country);
    return {
      site,
      order: idx + 1,
      legStraightLineKm: leg,
      cumulativeStraightLineKm: cumulative,
      isInternational: isIntl,
    };
  });

  const safeDays = Math.max(1, Math.min(90, Math.round(days || 1)));
  return {
    stops,
    totalStraightLineKm: cumulative,
    hasInternationalStops: intlSet.size > 0,
    internationalCountries: [...intlSet].sort(),
    estimatedStopsPerDay: stops.length ? Number((stops.length / safeDays).toFixed(1)) : 0,
  };
}

export function encodeShareablePlan(plan: {
  name: string;
  startLabel: string;
  startLat: number;
  startLng: number;
  days: number;
  siteIds: string[];
}): string {
  const compact = {
    n: plan.name.slice(0, 60),
    l: plan.startLabel.slice(0, 60),
    a: Number(plan.startLat.toFixed(4)),
    o: Number(plan.startLng.toFixed(4)),
    d: Math.max(1, Math.min(90, Math.round(plan.days))),
    s: plan.siteIds.slice(0, 40),
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShareablePlan(
  encoded: string,
  validSiteIds: Set<string>
): {
  name: string;
  startLabel: string;
  startLat: number;
  startLng: number;
  days: number;
  siteIds: string[];
} | null {
  if (!encoded || encoded.length > 4000) return null;
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    const lat = Number(parsed.a);
    const lng = Number(parsed.o);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return null;
    }
    const rawIds = Array.isArray(parsed.s) ? parsed.s : [];
    const siteIds = rawIds
      .filter((x): x is string => typeof x === "string" && validSiteIds.has(x))
      .slice(0, 40);
    if (siteIds.length === 0) return null;
    return {
      name: typeof parsed.n === "string" ? parsed.n.slice(0, 60) : "Shared Yatra Plan",
      startLabel: typeof parsed.l === "string" ? parsed.l.slice(0, 60) : "Starting City",
      startLat: lat,
      startLng: lng,
      days: Math.max(1, Math.min(90, Math.round(Number(parsed.d) || 3))),
      siteIds,
    };
  } catch {
    return null;
  }
}

export function loadSavedPlans(): SavedYatraPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PLANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 25) : [];
  } catch {
    return [];
  }
}

export function persistSavedPlans(plans: SavedYatraPlan[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans.slice(0, 25)));
  } catch {
    // ignore storage quota errors
  }
}
