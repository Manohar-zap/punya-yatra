import { ALL_SITES } from "@/data/pilgrimages";
import type { VisitRecord } from "@/types/pilgrimage";

// Deterministic index map for all sacred sites (633+ sites fit in ~108 bytes!)
const UNIQUE_SITE_IDS = Array.from(new Set(ALL_SITES.map((s) => s.id)));
const SITE_TO_INDEX = new Map(UNIQUE_SITE_IDS.map((id, idx) => [id, idx]));
export const VALID_SITE_IDS = new Set(UNIQUE_SITE_IDS);

export type CompactLegacyVisit = [string, 0 | 1] | [string, 0 | 1, string];

export interface StoredYatraV2 {
  // Legacy per-ID visit map (backward compatible)
  v?: Record<string, CompactLegacyVisit>;
  // Ultra-compact Base64 bitmask for GPS-VERIFIED (Gold) sites
  b?: string;
  // Ultra-compact Base64 bitmask for SELF-LOGGED / UNVERIFIED (Silver) sites
  u?: string;
  // Sparse notes map keyed by siteId (only stores sites that actually have notes)
  m?: Record<string, string>;
  // Sparse date map keyed by site index string -> YYMMDD (server date for GPS, editable past date for Silver)
  d?: Record<string, string>;
  // Pilgrim badge name, selected deity theme, optional leaderboard opt-out (1 = hidden)
  n?: string;
  t?: string;
  h?: 1;
}

export function encodeBitmask(visitedIds: Iterable<string>): string {
  const byteLen = Math.ceil(UNIQUE_SITE_IDS.length / 8);
  const bytes = new Uint8Array(byteLen);
  for (const id of visitedIds) {
    const idx = SITE_TO_INDEX.get(id);
    if (idx === undefined) continue;
    bytes[idx >> 3] |= 1 << (idx & 7);
  }
  return Buffer.from(bytes).toString("base64");
}

export function decodeBitmask(b64?: string): Set<string> {
  const result = new Set<string>();
  if (!b64 || typeof b64 !== "string") return result;
  try {
    const buf = Buffer.from(b64, "base64");
    for (let i = 0; i < UNIQUE_SITE_IDS.length; i++) {
      const byteIdx = i >> 3;
      if (byteIdx >= buf.length) break;
      if ((buf[byteIdx] & (1 << (i & 7))) !== 0) {
        result.add(UNIQUE_SITE_IDS[i]);
      }
    }
  } catch {
    return result;
  }
  return result;
}

function expandShortDate(yy?: string): string {
  if (yy && /^\d{6}$/.test(yy)) {
    return `20${yy.slice(0, 2)}-${yy.slice(2, 4)}-${yy.slice(4, 6)}T00:00:00.000Z`;
  }
  return new Date().toISOString().slice(0, 10) + "T00:00:00.000Z";
}

export function toShortDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `${m[1].slice(2)}${m[2]}${m[3]}`;
}

export function expandStoredVisits(stored: StoredYatraV2): Record<string, VisitRecord> {
  const out: Record<string, VisitRecord> = {};

  // 1. Read legacy map if present
  if (stored.v && typeof stored.v === "object") {
    for (const [id, entry] of Object.entries(stored.v)) {
      if (!VALID_SITE_IDS.has(id) || !Array.isArray(entry)) continue;
      const dateStr = typeof entry[0] === "string" ? entry[0] : "";
      if (!/^\d{4}-\d{2}-\d{2}/.test(dateStr)) continue;
      out[id] = {
        visitedAt: dateStr.length === 10 ? `${dateStr}T00:00:00.000Z` : dateStr,
        verifiedByGps: entry[1] === 1,
        ...(typeof entry[2] === "string" && entry[2].length > 0 ? { note: entry[2] } : {}),
      };
    }
  }

  // 2. Merge ultra-compact bitmask visits
  // First add UNVERIFIED / self-logged (Silver) visits from `u`
  const fromUnverified = decodeBitmask(stored.u);
  for (const id of fromUnverified) {
    const idx = SITE_TO_INDEX.get(id);
    const shortDate = idx !== undefined ? stored.d?.[String(idx)] : undefined;
    const note = stored.m?.[id];
    out[id] = {
      visitedAt: expandShortDate(shortDate),
      verifiedByGps: false,
      ...(note ? { note } : out[id]?.note ? { note: out[id].note } : {}),
    };
  }

  // Then add GPS-VERIFIED (Gold) visits from `b` — always takes precedence!
  const fromMask = decodeBitmask(stored.b);
  for (const id of fromMask) {
    const idx = SITE_TO_INDEX.get(id);
    const shortDate = idx !== undefined ? stored.d?.[String(idx)] : undefined;
    const note = stored.m?.[id];
    out[id] = {
      visitedAt: out[id]?.verifiedByGps ? out[id].visitedAt : expandShortDate(shortDate),
      verifiedByGps: true,
      ...(note ? { note } : out[id]?.note ? { note: out[id].note } : {}),
    };
  }

  // 3. Apply sparse notes overrides
  if (stored.m && typeof stored.m === "object") {
    for (const [id, note] of Object.entries(stored.m)) {
      if (out[id] && typeof note === "string" && note.length > 0) {
        out[id].note = note;
      }
    }
  }

  return out;
}

export function buildStoredPayload(params: {
  visits: Record<string, VisitRecord>;
  pilgrimName?: string;
  selectedTheme?: string;
  hideFromLeaderboard?: boolean;
}): StoredYatraV2 {
  const visitedIds = Object.keys(params.visits).filter((id) => VALID_SITE_IDS.has(id));
  const verifiedIds = visitedIds.filter((id) => params.visits[id]?.verifiedByGps === true);
  const unverifiedIds = visitedIds.filter((id) => params.visits[id]?.verifiedByGps !== true);
  const b = encodeBitmask(verifiedIds);
  const u = unverifiedIds.length > 0 ? encodeBitmask(unverifiedIds) : undefined;

  const m: Record<string, string> = {};
  const d: Record<string, string> = {};

  for (const id of visitedIds) {
    const rec = params.visits[id];
    const idx = SITE_TO_INDEX.get(id);
    if (idx !== undefined && rec?.visitedAt) {
      d[String(idx)] = toShortDate(rec.visitedAt);
    }
    if (rec?.note && rec.note.trim().length > 0) {
      m[id] = rec.note.trim().slice(0, 140);
    }
  }

  const base: StoredYatraV2 = {
    b,
    ...(u ? { u } : {}),
    ...(Object.keys(m).length > 0 ? { m } : {}),
    ...(params.pilgrimName ? { n: params.pilgrimName } : {}),
    ...(params.selectedTheme ? { t: params.selectedTheme } : {}),
    ...(params.hideFromLeaderboard ? { h: 1 } : {}),
  };

  // Include per-site dates when payload fits comfortably under 7.4 KB
  const withDates: StoredYatraV2 = {
    ...base,
    ...(Object.keys(d).length > 0 ? { d } : {}),
  };

  const sizeWithDates = Buffer.byteLength(JSON.stringify(withDates), "utf8");
  return sizeWithDates <= 7400 ? withDates : base;
}
