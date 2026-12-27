import { SHARED_MAPS_LIST_URLS } from "@/data/sharedMapsLists";
import type { CoordinateConfidence, EditorialStatus, TrustLabelId } from "@/types/pilgrimage";

export type SealTier = "gold" | "silver" | "mixed";

/**
 * Automatically assigns a seal tier from actual visit records (never user-selectable):
 * - gold: all visits are live location checks (verifiedByGps === true)
 * - mixed: combination of live location checks and past/manual visits
 * - silver: only past/manual visits
 */
export function resolveSealTier(
  completedCount: number,
  verifiedCount: number
): SealTier {
  const unverifiedCount = Math.max(0, completedCount - verifiedCount);
  if (verifiedCount >= 1 && unverifiedCount >= 1) return "mixed";
  if (verifiedCount >= 1) return "gold";
  if (completedCount >= 1) return "silver";
  return "gold";
}

export const TRUST_LABELS: Record<
  TrustLabelId,
  { id: TrustLabelId; label: string; description: string }
> = {
  official_source_linked: {
    id: "official_source_linked",
    label: "Official source linked",
    description: "A relevant temple trust, institution, or government/heritage source is linked; not a blanket guarantee.",
  },
  editorially_reviewed: {
    id: "editorially_reviewed",
    label: "Editorially reviewed",
    description: "Checked against Punya Yatra's published editorial policy.",
  },
  community_reported: {
    id: "community_reported",
    label: "Community reported",
    description: "User-submitted information awaiting full editorial review.",
  },
  approximate_location: {
    id: "approximate_location",
    label: "Approximate location",
    description: "Useful for orientation and distance ranking; not yet confirmed to the exact entrance pin.",
  },
  disputed_variant: {
    id: "disputed_variant",
    label: "Disputed / variant",
    description: "Regional traditions or textual sources differ on membership or identity.",
  },
  temporarily_unconfirmed: {
    id: "temporarily_unconfirmed",
    label: "Temporarily unconfirmed",
    description: "Current timings, access rules, or operating status could not be confirmed.",
  },
};

export interface CircuitScopeMeta {
  expectedNote: string;
  trustLabel: TrustLabelId;
}

/**
 * Tradition-aware scope and variant notes for circuits where counts or
 * identities legitimately differ across regions, Puranas, or editions.
 */
export const CIRCUIT_SCOPE_NOTES: Record<string, CircuitScopeMeta> = {
  "shakti-peethas": {
    expectedNote:
      "Unified discovery view consolidating 4 Adi, 18 Ashtadasha Maha, and 51/52 Shakti Peetha traditions; counts vary by Purana and region.",
    trustLabel: "disputed_variant",
  },
  "char-dham": {
    expectedNote:
      "Pan-India Adi Shankaracharya Char Dham (distinct from Uttarakhand's Chota Char Dham).",
    trustLabel: "editorially_reviewed",
  },
  "chota-char-dham": {
    expectedNote:
      "Himalayan Uttarakhand Char Dham circuit (distinct from the pan-India Char Dham).",
    trustLabel: "editorially_reviewed",
  },
  "paadal-petra": {
    expectedNote:
      "Traditional canon is commonly listed as 274–276 shrines depending on edition.",
    trustLabel: "disputed_variant",
  },
  "divya-desams": {
    expectedNote:
      "Of the 108 traditional Divya Desams, 106 are earthly shrines and 2 are celestial realms.",
    trustLabel: "editorially_reviewed",
  },
  "chausath-yogini": {
    expectedNote:
      "“64” refers to the sacred Yogini iconography; surviving independent temple complexes vary across India.",
    trustLabel: "disputed_variant",
  },
  "pancha-kailash": {
    expectedNote: "Traditional Himalayan set; exact routes and seasonal access vary.",
    trustLabel: "temporarily_unconfirmed",
  },
  "pancha-dwarka": {
    expectedNote: "Regional Vaishnava tradition; some lists include alternate Gujarat shrines.",
    trustLabel: "disputed_variant",
  },
  "pancha-madhava": {
    expectedNote: "Regional temple grouping; memberships vary slightly across local traditions.",
    trustLabel: "disputed_variant",
  },
  "pancha-ranga": {
    expectedNote: "Five sacred Kaveri river shrines; ordering and alternate inclusions vary regionally.",
    trustLabel: "disputed_variant",
  },
  jyotirlingas: {
    expectedNote:
      "12 traditional shrines; Vaidyanath, Nageshwar, and Bhimashankar have recognized regional claimant traditions.",
    trustLabel: "disputed_variant",
  },
};

export function getMapsListStatus(groupId: string): {
  status: "linked" | "fallback";
  url: string | null;
  label: string;
} {
  const url = SHARED_MAPS_LIST_URLS[groupId] ?? null;
  if (url) {
    return {
      status: "linked",
      url,
      label: "Shared Google Maps list available",
    };
  }
  return {
    status: "fallback",
    url: null,
    label: "Per-site Google Maps links & copy fallback (no combined list linked yet)",
  };
}

export function getCoordinateConfidenceLabel(c?: CoordinateConfidence): string {
  switch (c) {
    case "verified_entrance":
      return "Entrance pin verified";
    case "verified_complex":
      return "Temple complex verified";
    case "community_reported":
      return "Community reported";
    default:
      return "Approximate location";
  }
}

export function getEditorialStatusLabel(s?: EditorialStatus): string {
  switch (s) {
    case "verified":
      return "Verified";
    case "reviewed":
      return "Editorially reviewed";
    case "disputed":
      return "Disputed / variant";
    case "community_submitted":
      return "Community reported";
    case "deprecated":
      return "Deprecated";
    default:
      return "Baseline record";
  }
}

export const GPS_INTEGRITY_NOTE =
  "Browser GPS checks device-reported coordinates at check-in time; it is not cryptographic proof of physical presence.";
