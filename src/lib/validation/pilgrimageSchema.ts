import type { PilgrimageGroup, SacredSite } from "@/types/pilgrimage";

export interface ValidationIssue {
  level: "error" | "warning";
  code: string;
  message: string;
  ref?: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  if (typeof lat !== "number" || typeof lng !== "number") return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

export function isValidHttpsUrl(raw: unknown): boolean {
  if (typeof raw !== "string" || !raw.trim()) return false;
  try {
    const u = new URL(raw);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizePastDateIso(
  raw: unknown,
  todayIso = new Date().toISOString().slice(0, 10)
): string {
  if (typeof raw !== "string") return `${todayIso}T00:00:00.000Z`;
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return `${todayIso}T00:00:00.000Z`;
  const dateOnly = `${m[1]}-${m[2]}-${m[3]}`;
  if (dateOnly < "2000-01-01" || dateOnly > todayIso) {
    return `${todayIso}T00:00:00.000Z`;
  }
  return `${dateOnly}T00:00:00.000Z`;
}

export function validateSite(site: SacredSite, groupId: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const ref = `${groupId}/${site.id || "<missing>"}`;

  if (!site.id?.trim()) {
    issues.push({ level: "error", code: "MISSING_ID", message: "Site is missing a stable ID.", ref });
  }
  if (!site.name?.trim()) {
    issues.push({ level: "error", code: "MISSING_NAME", message: "Site is missing a display name.", ref });
  }
  if (!site.location?.trim()) {
    issues.push({ level: "error", code: "MISSING_LOCATION", message: "Site is missing location text.", ref });
  }
  if (!isValidCoordinate(site.lat, site.lng)) {
    issues.push({
      level: "error",
      code: "INVALID_COORDS",
      message: `Invalid coordinates (${String(site.lat)}, ${String(site.lng)}).`,
      ref,
    });
  }
  if (!isValidHttpsUrl(site.mapsUrl)) {
    issues.push({
      level: "error",
      code: "INVALID_MAPS_URL",
      message: "Site mapsUrl must be a valid HTTPS URL.",
      ref,
    });
  }
  if (!site.country?.trim()) {
    issues.push({ level: "warning", code: "MISSING_COUNTRY", message: "Site country is blank.", ref });
  }
  return issues;
}

export function validateDataset(
  groups: PilgrimageGroup[],
  sharedMapsUrls: Record<string, string>
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const seenGroupIds = new Set<string>();
  const seenSiteIds = new Set<string>();

  for (const g of groups) {
    if (!g.id?.trim()) {
      issues.push({ level: "error", code: "GROUP_MISSING_ID", message: "Circuit missing ID." });
      continue;
    }
    if (seenGroupIds.has(g.id)) {
      issues.push({ level: "error", code: "DUP_GROUP_ID", message: `Duplicate circuit ID: ${g.id}`, ref: g.id });
    }
    seenGroupIds.add(g.id);

    if (g.sites.length === 0) {
      issues.push({ level: "error", code: "EMPTY_GROUP", message: `Circuit ${g.id} has zero sites.`, ref: g.id });
    }

    for (const s of g.sites) {
      if (seenSiteIds.has(s.id)) {
        issues.push({
          level: "error",
          code: "DUP_SITE_ID",
          message: `Duplicate site ID across dataset: ${s.id}`,
          ref: `${g.id}/${s.id}`,
        });
      }
      seenSiteIds.add(s.id);
      issues.push(...validateSite(s, g.id));
    }
  }

  for (const [key, url] of Object.entries(sharedMapsUrls)) {
    if (!seenGroupIds.has(key)) {
      issues.push({
        level: "error",
        code: "ORPHAN_MAPS_KEY",
        message: `Shared Maps list key "${key}" does not match any circuit ID.`,
        ref: key,
      });
    }
    if (!isValidHttpsUrl(url)) {
      issues.push({
        level: "error",
        code: "INVALID_SHARED_LIST_URL",
        message: `Shared Maps list URL for "${key}" is not valid HTTPS.`,
        ref: key,
      });
    }
  }

  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  return { ok: errors.length === 0, errors, warnings };
}
