export type SubGroupTag = "Adi" | "Maha" | "51 Shakti";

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
}
