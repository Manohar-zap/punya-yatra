/**
 * Canonical cross-circuit place mapping (zero mutation to existing site IDs or bitmask indices!).
 *
 * Maps identical real-world shrines/sites that appear across multiple pilgrimage circuits
 * to a single canonical place ID so the Progress Dashboard and Yatra Planner NEVER double-count
 * them. Distinct shrines located inside the same temple complex (e.g., Maa Bimala vs Jagannath,
 * Govindaraja Perumal vs Nataraja, Bhramaramba vs Mallikarjuna) intentionally keep separate IDs.
 */
export const CANONICAL_PLACE_ID_MAP: Record<string, string> = {
  // Badrinath (5 records -> 1 canonical temple)
  "cd-1": "place:badrinath",
  "ccd-4": "place:badrinath",
  "sb-1": "place:badrinath",
  "svv-7": "place:badrinath",
  "ddx-104": "place:badrinath",

  // Kedarnath (4 records -> 1 canonical temple)
  "jyo-5": "place:kedarnath",
  "ccd-3": "place:kedarnath",
  "pk-1": "place:kedarnath",
  "ppx-275": "place:kedarnath",

  // Ramanathaswamy, Rameswaram (4 records -> 1 canonical temple)
  "jyo-11": "place:rameswaram",
  "cd-4": "place:rameswaram",
  "ppx-205": "place:rameswaram",
  "ram-8": "place:rameswaram",

  // Dwarkadhish, Dwarka (3 records -> 1 canonical temple)
  "cd-2": "place:dwarkadhish",
  "pd-1": "place:dwarkadhish",
  "krs-8": "place:dwarkadhish",

  // Jagannath, Puri (2 records -> 1 canonical temple; Maa Bimala sp-bimala kept distinct)
  "cd-3": "place:jagannath-puri",
  "odi-1": "place:jagannath-puri",

  // Chidambaram Nataraja (2 records -> 1 canonical shrine; Govindaraja ddx-40 kept distinct)
  "pb-5": "place:chidambaram-nataraja",
  "psb-1": "place:chidambaram-nataraja",

  // Nageshwar Jyotirlinga, Dwarka
  "jyo-10": "place:nageshwar-dwarka",
  "pd-4": "place:nageshwar-dwarka",

  // Jambukeswarar, Thiruvanaikkaval
  "pb-2": "place:jambukeswarar",
  "ppx-34": "place:jambukeswarar",

  // Thirunallar Dharbaranyeswarar
  "ng-7": "place:thirunallar",
  "sv-2": "place:thirunallar",

  // Srirangam Ranganathaswamy
  "pr-3": "place:srirangam",
  "svv-1": "place:srirangam",

  // Uttamar Kovil (Thirukkarambanoor)
  "ddx-3": "place:uttamar-kovil",
  "brh-11": "place:uttamar-kovil",

  // Krishna Janmabhoomi, Mathura
  "ddx-101": "place:mathura-janmabhoomi",
  "krs-1": "place:mathura-janmabhoomi",

  // Gokul / Thiruvaaipadi
  "ddx-102": "place:gokul-thiruvaaipadi",
  "krs-3": "place:gokul-thiruvaaipadi",

  // Anjanadri Hill / Kishkindha
  "ram-7": "place:anjanadri-hampi",
  "han-5": "place:anjanadri-hampi",

  // Brahma Sarovar, Kurukshetra
  "krs-7": "place:brahma-sarovar",
  "brh-7": "place:brahma-sarovar",

  // Har Ki Pauri, Haridwar
  "km-2": "place:har-ki-pauri",
  "ssn-1": "place:har-ki-pauri",

  // Amirthakadeswarar, Thirukadaiyur
  "ave-7": "place:thirukadaiyur",
  "ppx-163": "place:thirukadaiyur",

  // Mallikarjuna, Srisailam (Bhramaramba sp-bhramaramba kept distinct)
  "jyo-2": "place:srisailam-mallikarjuna",
  "ppx-272": "place:srisailam-mallikarjuna",
};

export function getCanonicalPlaceId(siteId: string): string {
  return CANONICAL_PLACE_ID_MAP[siteId] ?? siteId;
}

/**
 * Countries considered outside India for cross-border itinerary separation warnings.
 */
export function isInternationalDestination(country: string): boolean {
  const c = country.trim().toLowerCase();
  return c !== "" && c !== "india";
}
