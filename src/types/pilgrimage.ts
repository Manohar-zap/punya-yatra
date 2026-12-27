export type SubGroupTag = "Adi" | "Maha" | "51 Shakti";

export type EntityType =
  | "temple"
  | "matha"
  | "gurudwara"
  | "stupa"
  | "monastery"
  | "tirtha"
  | "lake"
  | "mountain"
  | "river"
  | "city"
  | "route_waypoint";

export type CoordinateConfidence =
  | "verified_entrance"
  | "verified_complex"
  | "approximate"
  | "community_reported";

export type EditorialStatus =
  | "draft"
  | "community_submitted"
  | "reviewed"
  | "verified"
  | "disputed"
  | "deprecated";

export type TrustLabelId =
  | "official_source_linked"
  | "editorially_reviewed"
  | "community_reported"
  | "approximate_location"
  | "disputed_variant"
  | "temporarily_unconfirmed";

export interface SourceReference {
  title: string;
  publisher?: string;
  url?: string;
  accessedAt?: string;
  claimSupported?: string;
}

export type DeityCategory =
  | "shiva"
  | "shakti"
  | "vishnu"
  | "brahma"
  | "ganesha"
  | "murugan"
  | "ayyappa"
  | "hanuman"
  | "dattatreya"
  | "rivers"
  | "navagraha";

export interface SacredSite {
  id: string;
  name: string;
  location: string;
  state: string;
  country: string;
  deity: string;
  deityCategory: DeityCategory;
  lat: number;
  lng: number;
  notes?: string;
  subTags?: SubGroupTag[];
  mapsUrl: string;
  // Optional Blueprint canonical / provenance metadata (non-breaking)
  canonicalName?: string;
  alternateNames?: string[];
  entityType?: EntityType;
  coordinateConfidence?: CoordinateConfidence;
  editorialStatus?: EditorialStatus;
  sources?: SourceReference[];
}

export interface PilgrimageGroup {
  id: string;
  title: string;
  sanskritTitle: string;
  badgeTitle: string;
  badgeSanskrit: string;
  badgeSubtitle: string;
  description: string;
  image: string; // iconic artwork in /public/images/
  tier: "major" | "circuit";
  accent: string;
  accentSecondary: string;
  deities: DeityCategory[]; // deities represented in this group
  sites: SacredSite[];
  // Optional Blueprint provenance / completeness metadata (non-breaking)
  expectedTraditionalCount?: number;
  completenessStatus?: "complete" | "variant" | "curated" | "in_audit";
  sources?: SourceReference[];
}

export interface VisitRecord {
  visitedAt: string;
  note?: string;
  verifiedByGps?: boolean;
}

export interface UserLocation {
  label: string;
  lat: number;
  lng: number;
  source: "gps" | "search" | "preset";
}

export interface AppState {
  visits: Record<string, VisitRecord>;
  customSites: SacredSite[];
  pilgrimName: string;
  lastLocation?: UserLocation;
  selectedTheme?: "all" | DeityCategory;
  hideFromLeaderboard?: boolean;
}
