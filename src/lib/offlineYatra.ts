import { FESTIVAL_EVENTS, type FestivalEvent } from "@/data/festivals";
import { CIRCUIT_HERITAGE, type CircuitHeritageInfo } from "@/data/heritage";
import { PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import { SHARED_MAPS_LIST_URLS } from "@/data/sharedMapsLists";
import { ALL_CATALOG_SITES, getEntityTypeLabel } from "@/lib/catalog";
import { computePlanSummary, type SavedYatraPlan } from "@/lib/yatraPlanner";

export const OFFLINE_PACK_VERSION = "1.0.0";
export const OFFLINE_STORAGE_KEY = "punya-yatra:offline-packs:v1";
export const OFFLINE_CACHE_NAME = "punya-yatra-offline-v1";

export interface OfflineSiteEntry {
  id: string;
  name: string;
  location: string;
  state: string;
  country: string;
  deity: string;
  entityLabel: string;
  lat: number;
  lng: number;
  notes?: string;
  mapsUrl: string;
  editorialStatus: string;
  coordinateConfidence: string;
  legStraightLineKm?: number;
}

export interface OfflinePack {
  packId: string; // e.g. "circuit:jyotirlingas" or "plan:<id>"
  kind: "circuit" | "plan";
  refId: string;
  version: string;
  title: string;
  subtitle: string;
  image?: string;
  downloadedAt: string;
  siteCount: number;
  estimatedBytes: number;
  sharedMapsListUrl: string | null;
  heritage: CircuitHeritageInfo | null;
  relatedFestivals: Array<{
    id: string;
    name: string;
    typicalWindow: string;
    date2027Label: string;
    isTentative: boolean;
  }>;
  sites: OfflineSiteEntry[];
}

const catalogById = new Map(ALL_CATALOG_SITES.map((s) => [s.id, s]));

function estimateUtf8Bytes(value: unknown): number {
  const str = JSON.stringify(value);
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(str).length;
  }
  return str.length;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildCircuitOfflinePack(groupId: string): OfflinePack | null {
  const group = PILGRIMAGE_GROUPS.find((g) => g.id === groupId);
  if (!group) return null;

  const sites: OfflineSiteEntry[] = group.sites.map((s) => {
    const cat = catalogById.get(s.id);
    return {
      id: s.id,
      name: s.name,
      location: s.location,
      state: s.state,
      country: s.country,
      deity: s.deity,
      entityLabel: getEntityTypeLabel(cat?.resolvedEntityType ?? "temple"),
      lat: s.lat,
      lng: s.lng,
      notes: s.notes,
      mapsUrl: s.mapsUrl,
      editorialStatus: cat?.resolvedEditorialStatus ?? "draft",
      coordinateConfidence: cat?.resolvedCoordinateConfidence ?? "approximate",
    };
  });

  const relatedFestivals = FESTIVAL_EVENTS.filter((f: FestivalEvent) =>
    f.groupIds.includes(group.id)
  ).map((f) => ({
    id: f.id,
    name: f.name,
    typicalWindow: f.typicalWindow,
    date2027Label: f.date2027Label,
    isTentative: f.isTentative,
  }));

  const pack: OfflinePack = {
    packId: `circuit:${group.id}`,
    kind: "circuit",
    refId: group.id,
    version: OFFLINE_PACK_VERSION,
    title: group.title,
    subtitle: `${group.sanskritTitle} · ${group.sites.length} sacred sites`,
    image: group.image,
    downloadedAt: new Date().toISOString(),
    siteCount: sites.length,
    estimatedBytes: 0,
    sharedMapsListUrl: SHARED_MAPS_LIST_URLS[group.id] ?? null,
    heritage: CIRCUIT_HERITAGE[group.id] ?? null,
    relatedFestivals,
    sites,
  };
  pack.estimatedBytes = estimateUtf8Bytes(pack);
  return pack;
}

export function buildPlanOfflinePack(plan: SavedYatraPlan): OfflinePack | null {
  const resolved = plan.siteIds
    .map((id) => catalogById.get(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  if (resolved.length === 0) return null;

  const summary = computePlanSummary(
    resolved,
    plan.startLat,
    plan.startLng,
    plan.days
  );

  const sites: OfflineSiteEntry[] = summary.stops.map((stop) => ({
    id: stop.site.id,
    name: stop.site.name,
    location: stop.site.location,
    state: stop.site.state,
    country: stop.site.country,
    deity: stop.site.deity,
    entityLabel: getEntityTypeLabel(stop.site.resolvedEntityType),
    lat: stop.site.lat,
    lng: stop.site.lng,
    notes: stop.site.notes,
    mapsUrl: stop.site.mapsUrl,
    editorialStatus: stop.site.resolvedEditorialStatus,
    coordinateConfidence: stop.site.resolvedCoordinateConfidence,
    legStraightLineKm: Number(stop.legStraightLineKm.toFixed(1)),
  }));

  const pack: OfflinePack = {
    packId: `plan:${plan.id}`,
    kind: "plan",
    refId: plan.id,
    version: OFFLINE_PACK_VERSION,
    title: plan.name,
    subtitle: `Start: ${plan.startLabel} · ${plan.days} day${plan.days === 1 ? "" : "s"} · ${sites.length} stops`,
    image: resolved[0]?.groupImage,
    downloadedAt: new Date().toISOString(),
    siteCount: sites.length,
    estimatedBytes: 0,
    sharedMapsListUrl: null,
    heritage: null,
    relatedFestivals: [],
    sites,
  };
  pack.estimatedBytes = estimateUtf8Bytes(pack);
  return pack;
}

export function isPackOutdated(pack: OfflinePack): boolean {
  if (pack.version !== OFFLINE_PACK_VERSION) return true;
  if (pack.kind === "circuit") {
    const group = PILGRIMAGE_GROUPS.find((g) => g.id === pack.refId);
    if (!group) return false;
    return group.sites.length !== pack.siteCount;
  }
  return false;
}

export function loadOfflinePacks(): OfflinePack[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is OfflinePack =>
        Boolean(
          p &&
            typeof p === "object" &&
            typeof p.packId === "string" &&
            Array.isArray(p.sites)
        )
    );
  } catch {
    return [];
  }
}

export function persistOfflinePacks(packs: OfflinePack[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(packs));
    return true;
  } catch {
    return false;
  }
}

/**
 * Caches the serialized pack JSON + optional circuit artwork inside Browser Cache Storage
 * so files remain accessible even when completely offline. Safe no-op in unsupported envs.
 */
export async function cacheOfflinePackAssets(pack: OfflinePack): Promise<void> {
  if (typeof window === "undefined" || typeof caches === "undefined") return;
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const jsonUrl = `/__offline__/packs/${encodeURIComponent(pack.packId)}.json`;
    await cache.put(
      jsonUrl,
      new Response(JSON.stringify(pack), {
        headers: { "Content-Type": "application/json; charset=utf-8" },
      })
    );
    if (pack.image && pack.image.startsWith("/images/")) {
      const res = await fetch(pack.image, { credentials: "same-origin" });
      if (res.ok) await cache.put(pack.image, res);
    }
  } catch {
    // Graceful fallback: localStorage still retains structured text/links offline
  }
}

export async function removeOfflinePackAssets(pack: OfflinePack): Promise<void> {
  if (typeof window === "undefined" || typeof caches === "undefined") return;
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const jsonUrl = `/__offline__/packs/${encodeURIComponent(pack.packId)}.json`;
    await cache.delete(jsonUrl);
  } catch {
    // Ignore Cache Storage deletion failures
  }
}

export async function saveOfflinePack(pack: OfflinePack): Promise<{
  ok: boolean;
  packs: OfflinePack[];
}> {
  const existing = loadOfflinePacks().filter((p) => p.packId !== pack.packId);
  const next = [pack, ...existing];
  const ok = persistOfflinePacks(next);
  if (ok) {
    await cacheOfflinePackAssets(pack);
  }
  return { ok, packs: next };
}

export async function removeOfflinePack(packId: string): Promise<OfflinePack[]> {
  const all = loadOfflinePacks();
  const target = all.find((p) => p.packId === packId);
  const next = all.filter((p) => p.packId !== packId);
  persistOfflinePacks(next);
  if (target) await removeOfflinePackAssets(target);
  return next;
}

export async function clearAllOfflinePacks(): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(OFFLINE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  if (typeof caches !== "undefined") {
    try {
      await caches.delete(OFFLINE_CACHE_NAME);
    } catch {
      // ignore
    }
  }
}

export function getOfflineStorageStats(packs: OfflinePack[]): {
  circuitCount: number;
  planCount: number;
  totalSites: number;
  totalBytes: number;
} {
  let circuitCount = 0;
  let planCount = 0;
  let totalSites = 0;
  let totalBytes = 0;
  for (const p of packs) {
    if (p.kind === "circuit") circuitCount += 1;
    else planCount += 1;
    totalSites += p.siteCount;
    totalBytes += p.estimatedBytes;
  }
  return { circuitCount, planCount, totalSites, totalBytes };
}

export function downloadPackAsJson(pack: OfflinePack): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([JSON.stringify(pack, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `punya-yatra-offline-${pack.refId}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";
  if (window.location.protocol !== "https:" && !isLocal) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {
    // Non-fatal: offline structured packs remain available in localStorage
  });
}
