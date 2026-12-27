import { haversineKm } from "@/lib/geo";
import {
  isValidCoordinate,
  normalizePastDateIso,
} from "@/lib/validation/pilgrimageSchema";
import type { SacredSite, VisitRecord } from "@/types/pilgrimage";

// Geofence & accuracy policy constants (single source of truth for API + UI + tests)
export const DIRECT_RADIUS_KM = 3;
export const MAX_CHECKIN_RADIUS_KM = 10;
export const MAX_ACCEPTABLE_ACCURACY_M = 5000;
export const MAX_METADATA_BYTES = 7800;
export const MAX_INCOMING_VISIT_KEYS = 1000;
export const MAX_NOTE_LENGTH = 140;

export function stripControlChars(s: string): string {
  return s.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

export type CheckinValidationOutcome =
  | {
      ok: false;
      status: 400 | 403 | 409 | 422;
      body: Record<string, unknown>;
    }
  | {
      ok: true;
      site: SacredSite;
      distanceKm: number;
      directZone: boolean;
      accuracyM: number;
      visitedAt: string;
      verificationMethod: "browser_geolocation";
    };

/**
 * Pure server-side check-in validator.
 * - Strictly requires finite numeric lat/lng within valid ranges (no coercion of null/""/boolean).
 * - Strictly requires finite positive accuracy <= MAX_ACCEPTABLE_ACCURACY_M.
 * - Validates shrine ID exists in canonical dataset.
 * - Computes distance server-side using Haversine (3 km direct / 10 km accepted radius).
 * - Ignores any client-supplied verification flags or timestamps.
 * - Rejects duplicate check-ins when a Gold live-location record already exists (HTTP 409).
 *
 * Note: Browser GPS verifies device-reported location at check-in time, NOT temple entry.
 */
export function validateCheckinRequest(
  rawBody: unknown,
  siteMap: Map<string, SacredSite>,
  existingVisits: Record<string, VisitRecord>,
  nowIso: string = new Date().toISOString()
): CheckinValidationOutcome {
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return {
      ok: false,
      status: 400,
      body: { error: "Invalid request payload." },
    };
  }

  const body = rawBody as Record<string, unknown>;
  const siteId = typeof body.siteId === "string" ? body.siteId.trim() : "";
  const site = siteMap.get(siteId);
  if (!site) {
    return {
      ok: false,
      status: 400,
      body: { error: "Unknown sacred site." },
    };
  }

  // Strictly reject missing, coerced, NaN, Infinite, out-of-range, or (0,0) coordinates
  if (!isValidCoordinate(body.lat, body.lng)) {
    return {
      ok: false,
      status: 400,
      body: {
        error:
          "Invalid GPS coordinates. Latitude and longitude must be finite numbers within valid geographic ranges.",
      },
    };
  }
  const lat = body.lat as number;
  const lng = body.lng as number;

  // Strictly require valid, finite, strictly positive accuracy in meters
  if (
    typeof body.accuracy !== "number" ||
    !Number.isFinite(body.accuracy) ||
    body.accuracy <= 0
  ) {
    return {
      ok: false,
      status: 400,
      body: {
        error:
          "Missing or invalid GPS accuracy reading. Please enable high-accuracy location and try again, or log this visit as Silver.",
      },
    };
  }
  const accuracyM = body.accuracy;

  if (accuracyM > MAX_ACCEPTABLE_ACCURACY_M) {
    return {
      ok: false,
      status: 422,
      body: {
        error: `GPS accuracy (${Math.round(accuracyM)} m) exceeds the maximum threshold of ${MAX_ACCEPTABLE_ACCURACY_M} m. Move outdoors for a clearer signal or log as a Silver past visit.`,
        accuracy: Math.round(accuracyM),
        maxAccuracyM: MAX_ACCEPTABLE_ACCURACY_M,
      },
    };
  }

  // Prevent duplicate / replay check-ins overwriting an existing verified timestamp
  const existing = existingVisits[siteId];
  if (existing?.verifiedByGps === true) {
    return {
      ok: false,
      status: 409,
      body: {
        ok: false,
        duplicate: true,
        alreadyVerified: true,
        visitedAt: existing.visitedAt,
        error: `${site.name} already has a recorded location check-in.`,
      },
    };
  }

  const distanceKm = haversineKm(lat, lng, site.lat, site.lng);
  if (distanceKm > MAX_CHECKIN_RADIUS_KM) {
    return {
      ok: false,
      status: 403,
      body: {
        verified: false,
        distanceKm: Number(distanceKm.toFixed(2)),
        maxRadiusKm: MAX_CHECKIN_RADIUS_KM,
        error: `You are ${
          distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)
        } km away from ${site.name}. You must be within ${MAX_CHECKIN_RADIUS_KM} km to complete a location-based check-in.`,
      },
    };
  }

  return {
    ok: true,
    site,
    distanceKm: Number(distanceKm.toFixed(2)),
    directZone: distanceKm <= DIRECT_RADIUS_KM,
    accuracyM: Math.round(accuracyM),
    visitedAt: nowIso,
    verificationMethod: "browser_geolocation",
  };
}

/**
 * Applies client-submitted progress updates while enforcing server-side integrity:
 * - Unknown site IDs (including __proto__/constructor) are skipped.
 * - Gold (verifiedByGps: true) visits: ONLY note may be edited; timestamp & flag are immutable.
 * - Silver (verifiedByGps: false) visits: date (clamped 2000-01-01..today) & note may be edited; flag stays false.
 * - New visits: ONLY accepted when explicitly submitted as Silver (verifiedByGps === false).
 */
export function applyProgressVisitUpdates(
  existingVisits: Record<string, VisitRecord>,
  incomingRaw: unknown,
  validSiteIds: Set<string>,
  todayIso: string = new Date().toISOString().slice(0, 10)
):
  | { ok: false; status: 400; error: string }
  | { ok: true; visits: Record<string, VisitRecord> } {
  if (!incomingRaw || typeof incomingRaw !== "object" || Array.isArray(incomingRaw)) {
    return { ok: false, status: 400, error: "Invalid visits payload." };
  }

  const incoming = incomingRaw as Record<string, unknown>;
  const entries = Object.entries(incoming);
  if (entries.length > MAX_INCOMING_VISIT_KEYS) {
    return {
      ok: false,
      status: 400,
      error: "Too many visit records in a single update.",
    };
  }

  const visits: Record<string, VisitRecord> = {};
  for (const [k, v] of Object.entries(existingVisits)) {
    visits[k] = { ...v };
  }

  for (const [id, inc] of entries) {
    if (!validSiteIds.has(id)) continue;
    if (!inc || typeof inc !== "object" || Array.isArray(inc)) continue;
    const rec = inc as Record<string, unknown>;
    const note =
      typeof rec.note === "string"
        ? stripControlChars(rec.note).slice(0, MAX_NOTE_LENGTH)
        : "";

    const existing = visits[id];
    if (existing?.verifiedByGps === true) {
      // Gold check-in: ONLY allow editing note; lock visitedAt & verifiedByGps strictly
      if (note) {
        existing.note = note;
      } else {
        delete existing.note;
      }
    } else if (existing) {
      // Silver unverified visit: allow updating date & note; force verifiedByGps: false
      existing.verifiedByGps = false;
      if (typeof rec.visitedAt === "string") {
        existing.visitedAt = normalizePastDateIso(rec.visitedAt, todayIso);
      }
      if (note) {
        existing.note = note;
      } else {
        delete existing.note;
      }
    } else if (rec.verifiedByGps === false) {
      // New Silver past visit (NEVER allowed to self-assign verifiedByGps: true)
      visits[id] = {
        visitedAt: normalizePastDateIso(rec.visitedAt, todayIso),
        verifiedByGps: false,
        ...(note ? { note } : {}),
      };
    }
  }

  return { ok: true, visits };
}
