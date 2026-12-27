# Punya Yatra — Editorial, Trust Labels & Source Policy

**Status:** Phase 0/1 Foundation · **Effective:** 2026-12-27

## 1. Guiding Principles

1. **Accuracy before scale:** A smaller verified dataset is stronger than a larger unverified list.
2. **Tradition-aware honesty:** Represent regional and sectarian variations without claiming one contested list is universally authoritative.
3. **Separate fact from tradition:** Distinguish documented history, traditional belief, local oral history, and modern interpretation.
4. **Never invent practical details:** Do not fabricate temple timings, phone numbers, official URLs, or accessibility details.

## 2. Trust Labels

These labels map directly to `src/lib/trust.ts`:

| Label | Meaning |
| --- | --- |
| **Official source linked** | A relevant temple trust, religious institution, or government/heritage source URL is linked for the claim. Not a blanket guarantee of every detail. |
| **Editorially reviewed** | A human reviewer checked the record against this policy. |
| **Community reported** | User-submitted information not yet fully reviewed. |
| **Approximate location** | Useful for orientation and distance ranking, not yet verified to the exact entrance or sanctum pin. |
| **Disputed / variant** | Sources or regional traditions differ; the circuit or shrine note explains the disagreement. |
| **Temporarily unconfirmed** | Current timings, access restrictions, or operating status could not be confirmed. |

## 3. Source & Rights Policy

Preferred primary sources (in priority order):
1. Official temple / matha / religious institution publications
2. Government tourism, state endowment, and archaeology departments (e.g., ASI)
3. UNESCO World Heritage / national heritage registries where applicable
4. Published catalogues and reputable academic scholarship

Google Maps may assist with navigation and discovery, but should **not** be the sole authority for religious identity, history, or canonical circuit membership.

For every future sourced record, capture:
- Record title & publisher
- URL and access date
- Exact claim supported
- Reviewer note & rights/attribution status

Do not republish copyrighted descriptions or photographs without permission.

## 4. Existing Circuit Notes Requiring Careful Representation

- **Shakti Peethas:** Unified discovery list consolidating Adi (4), Ashtadasha Maha (18), and broader 51/52 traditions; counts differ by Purana and regional lineage.
- **Char Dham vs Chota Char Dham:** Distinct pilgrimage traditions — never conflate the pan-India Adi Shankaracharya quartet with the Uttarakhand Himalayan circuit.
- **Paadal Petra Sthalams:** Traditional canon is commonly cited as 274–276 depending on edition; `loadedSites` reflects the exact dataset count (`src/data/paadalPetra.ts`).
- **Divya Desams:** 108 traditional hymns include 2 celestial realms (*Thiruppaarkadal*, *Paramapadam*) not reachable on a physical map.
- **Chausath Yogini:** "64" refers to the sacred Yogini iconography; surviving independent temple complexes vary across India.
- **Pancha Kailash / Pancha Madhava / Pancha Ranga / Pancha Dwarka:** Regional variations exist and should be labelled explicitly as curated variants.

## 5. Claims to Avoid Until Proven

- Avoid *"All temples in India"* or *"complete authoritative list"* without a defined scope and audit.
- Avoid *"Fraud-proof GPS"* or *"guaranteed physical presence"*.
- Avoid *"38/44 Maps lists complete"* (actual baseline verified by `scripts/audit-data.mjs` is **37/44 linked**).
- Avoid publishing adoption, accuracy, or uptime figures without instrumentation and a stated measurement period.
