# Punya Yatra — Milestone 1 Data Integrity & Audit Report

Generated automatically by `scripts/audit-data.mjs` on **2026-12-27**.

## 1. Automated Validation Summary (11 Checks)

| Check | Result | Status |
| --- | ---: | --- |
| Total Circuits | 44 (7 major + 37 additional) | Measured |
| Total Site Records | 711 | Measured |
| Unique Site IDs / Duplicate IDs | 711 / 0 dup | PASS |
| Invalid / Zero Coordinates | 0 | PASS |
| Integer Placeholder Coordinates | 1 | REVIEW |
| Missing Required Fields (ID/name/loc/state/country/URL) | 0 | PASS |
| Missing Circuit Membership | 0 | PASS |
| Invalid Entity Types | 0 | PASS |
| Missing Artwork Files | 0 | PASS |
| Shared Maps Lists Linked | 37 / 44 (0 orphan) | 7 pending |
| Cross-Circuit Overlap Clusters (<= ~110 m) | 25 | Milestone 2 dedup candidates |
| Same-Circuit Close-Coordinate Clusters | 10 | Manual pin review |
| Similar / Normalized Name Clusters | 7 | Canonical place candidates |
| Records Pending Structured Source Refs | 711 / 711 | Milestone 2 backfill |

## 2. Count Discrepancy Resolutions

- **Paadal Petra Sthalams (`276` IDs vs commonly cited `274`):** Classical Chola-era palm-leaf manuscripts compiled **274** shrines. Modern standard enumeration is **276** after adding two inscription-discovered *Puthiya Pathigam* temples — **Kiliyanur** (`ppx-266`) and **Thiruvidai Vasal / Thiruvidaivai** (both present in `src/data/paadalPetra.ts`).
- **Divya Desams (`106` IDs vs traditional `108`):** `106` earthly shrines are loaded (`ddx-1`..`ddx-106`); the remaining `2` are celestial realms (*Thiruppaarkadal* & *Paramapadam*) with no physical map coordinates.
- **Circuits (`44`):** Confirmed exactly **44** group definitions (`7` major + `37` additional circuits).
- **Shared Google Maps Lists (`37` vs old `38` claim):** Confirmed **37** valid URLs in `src/data/sharedMapsLists.ts` (previous regex counted the JSDoc comment). `7` circuits remain unlinked with per-site fallback links.

## 3. Inferred Non-Temple Entity Breakdown (Milestone 2 Backfill Target)

| Entity Type | Site Records |
| --- | ---: |
| `temple` | 672 |
| `city` | 11 |
| `mountain` | 8 |
| `lake` | 7 |
| `river` | 7 |
| `tirtha` | 5 |
| `route_waypoint` | 1 |

## 4. Integer Placeholder Coordinates (Manual Review Required)

- `paadal-petra/ppx-274` — **Kailasanathar (Indraneela Parvatham)** (`30, 82`)

## 5. Country / Territory Breakdown

| Country / Territory | Site Records |
| --- | ---: |
| India | 689 |
| Sri Lanka | 8 |
| Nepal | 4 |
| Bangladesh | 3 |
| China | 3 |
| Pakistan | 2 |
| Pakistan-administered Kashmir | 1 |
| Nepal / India | 1 |

## 6. 44-Circuit ↔ Shared Google Maps Reconciliation Matrix

| Circuit ID | Title | Tier | Loaded | Traditional / Scope Note | Countries | Maps Status |
| --- | --- | --- | ---: | --- | --- | --- |
| `jyotirlingas` | 12 Jyotirlingas | major | 12 | 12 traditional (regional claims exist for Vaidyanath/Nageshwar/Bhimashankar) | India | Linked |
| `shakti-peethas` | Shakti Peethas | major | 55 | 4 Adi / 18 Maha / 51–52 Shakti (consolidated) | Bangladesh, China, India, Nepal, Nepal / India, Pakistan, Pakistan-administered Kashmir, Sri Lanka | Linked |
| `char-dham` | Char Dham | major | 4 | 4 traditional (pan-India Adi Shankaracharya quartet) | India | Linked |
| `chota-char-dham` | Chota Char Dham | major | 4 | 4 traditional (Uttarakhand Himalayan circuit) | India | Linked |
| `sapta-puri` | Sapta Puri | major | 7 | 7 traditional sacred cities | India | Linked |
| `kumbh-mela` | Kumbh Mela Cities | major | 4 | 4 traditional sacred cities | India | Linked |
| `pancha-sarovar` | Pancha Sarovar | major | 5 | 5 traditional sacred lakes | China, India | Linked |
| `ashta-vinayaka` | Ashta Vinayaka | circuit | 8 | 8 traditional | India | Linked |
| `arupadai-veedu` | Arupadai Veedu | circuit | 6 | 6 traditional | India | Linked |
| `pancha-bhoota` | Pancha Bhoota Sthalams | circuit | 5 | 5 traditional | India | Linked |
| `pancha-kedar` | Pancha Kedar | circuit | 5 | 5 traditional | India | Linked |
| `pancha-prayag` | Pancha Prayag | circuit | 5 | 5 traditional river confluences | India | Linked |
| `navagraha-tn` | Navagraha Temples (TN) | circuit | 9 | 9 traditional | India | Linked |
| `nalambalam` | Nalambalam | circuit | 4 | Curated / regional count | India | Linked |
| `chausath-yogini` | Chausath Yogini Temples | circuit | 4 | 64 Yoginis (iconography; surviving temple sets vary) | India | Linked |
| `nava-tirupati` | Nava Tirupati | circuit | 9 | Curated / regional count | India | Linked |
| `navabrahma-temples` | Navabrahma Temples | circuit | 9 | Curated / regional count | India | Linked |
| `pancha-dwarka` | Pancha Dwarka | circuit | 5 | Curated / regional count | India | Linked |
| `pancha-ishwaram` | Pancha Ishwaram (Sri Lanka) | circuit | 5 | Curated / regional count | Sri Lanka | Linked |
| `pancha-kailash` | Pancha Kailash | circuit | 5 | Curated / regional count | China, India | Linked |
| `pancha-narasimha` | Pancha Narasimha Kshetras | circuit | 5 | Curated / regional count | India | Linked |
| `pancha-ranga` | Pancha Ranga Kshetras | circuit | 5 | Curated / regional count | India | Linked |
| `pancha-sabhai` | Pancha Sabhai | circuit | 5 | Curated / regional count | India | Linked |
| `pancharama-kshetras` | Pancharama Kshetras | circuit | 5 | Curated / regional count | India | Linked |
| `sapta-badri` | Sapta Badri | circuit | 7 | Curated / regional count | India | Linked |
| `sapta-vidanga` | Sapta Vidanga Sthalams | circuit | 7 | Curated / regional count | India | Linked |
| `swayam-vyakta-vishnu` | Swayam Vyakta Vishnu Kshetras | circuit | 8 | Curated / regional count | India | Linked |
| `ashta-veeratta` | Ashta Veeratta Sthalams | circuit | 8 | Curated / regional count | India | **Not linked (fallback)** |
| `nava-kailayam` | Nava Kailayam | circuit | 9 | Curated / regional count | India | **Not linked (fallback)** |
| `nava-durga` | Nava Durga (Kashi) | circuit | 9 | Curated / regional count | India | **Not linked (fallback)** |
| `pancha-madhava` | Pancha Madhava | circuit | 5 | Curated / regional count | India | **Not linked (fallback)** |
| `vidarbha-ashta-vinayaka` | Vidarbha Ashta Vinayaka | circuit | 8 | Curated / regional count | India | **Not linked (fallback)** |
| `divya-desams` | Divya Desams (108 Canon) | circuit | 106 | 108 traditional (106 earthly loaded + 2 celestial realms: Thiruppaarkadal & Paramapadam) | India, Nepal | **Not linked (fallback)** |
| `paadal-petra` | Paadal Petra Sthalams (274+ Canon) | circuit | 276 | 274 classic manuscripts / 276 modern standard (incl. Puthiya Pathigam: Kiliyanur & Thiruvidai Vasal) | India, Sri Lanka | **Not linked (fallback)** |
| `ramayana-circuit` | Ramayana Maha Circuit | circuit | 9 | Curated / regional count | India, Nepal | Linked |
| `krishna-circuit` | Sri Krishna Maha Circuit | circuit | 8 | Curated / regional count | India | Linked |
| `hanuman-shrines` | Major Hanuman Shrines | circuit | 9 | Curated / regional count | India | Linked |
| `nava-narasimha` | Nava Narasimha (Ahobilam) | circuit | 9 | Curated / regional count | India | Linked |
| `pancha-ayyappa` | Pancha Ayyappa / Sastha | circuit | 5 | Curated / regional count | India | Linked |
| `datta-peethas` | Dattatreya Peethas | circuit | 6 | Curated / regional count | India | Linked |
| `ashta-bhairava` | Ashta Bhairava of Kashi | circuit | 8 | Curated / regional count | India | Linked |
| `sapta-sindhu` | Sapta Sindhu (7 Sacred Rivers) | circuit | 7 | 7 traditional sacred rivers | India | Linked |
| `pancha-kshetras-odisha` | Pancha Kshetras of Odisha | circuit | 5 | Curated / regional count | India | Linked |
| `brahma-yatras` | Sacred Brahma Yatras | circuit | 12 | Curated / regional count | India | Linked |

## 7. Normalized Name Overlap Clusters (Canonicalization Candidates)

- `kedarnath`: `jyotirlingas/jyo-5` (Kedarnath) | `chota-char-dham/ccd-3` (Kedarnath Temple) | `pancha-kedar/pk-1` (Kedarnath)
- `ramanathaswamy`: `jyotirlingas/jyo-11` (Ramanathaswamy) | `char-dham/cd-4` (Ramanathaswamy Temple)
- `badrinath`: `char-dham/cd-1` (Badrinath Temple) | `chota-char-dham/ccd-4` (Badrinath Temple) | `sapta-badri/sb-1` (Badrinath) | `swayam-vyakta-vishnu/svv-7` (Badrinath)
- `dwarkadhish`: `char-dham/cd-2` (Dwarkadhish Temple) | `pancha-dwarka/pd-1` (Dwarkadhish Temple)
- `amirthakadeswarar thirukadaiyur`: `ashta-veeratta/ave-7` (Amirthakadeswarar (Thirukadaiyur)) | `paadal-petra/ppx-163` (Amirthakadeswarar (Thirukadaiyur))
- `ramanathaswamy rameswaram`: `paadal-petra/ppx-205` (Ramanathaswamy (Rameswaram)) | `ramayana-circuit/ram-8` (Ramanathaswamy (Rameswaram))
- `brahma sarovar kurukshetra`: `krishna-circuit/krs-7` (Brahma Sarovar (Kurukshetra)) | `brahma-yatras/brh-7` (Brahma Sarovar (Kurukshetra))

## 8. Same-Circuit Close-Coordinate Clusters (Manual Pin Review)

- `15.878,78.135`: `shakti-peethas/sp-jogulamba` (Jogulamba Temple), `navabrahma-temples/nb-1` (Bala Brahma Temple), `navabrahma-temples/nb-2` (Swarga Brahma Temple), `navabrahma-temples/nb-7` (Vira Brahma Temple)
- `15.879,78.135`: `navabrahma-temples/nb-3` (Padma Brahma Temple), `navabrahma-temples/nb-4` (Taraka Brahma Temple), `navabrahma-temples/nb-9` (Garuda Brahma Temple)
- `15.879,78.136`: `navabrahma-temples/nb-5` (Arka Brahma Temple), `navabrahma-temples/nb-8` (Vishwa Brahma Temple)
- `25.311,83.010`: `nava-durga/nd-7` (Kalaratri Devi), `nava-durga/nd-8` (Mahagauri (Annapurna))
- `11.017,79.467`: `paadal-petra/ppx-16` (Baluganathar (Thiruvaiyapadi)), `paadal-petra/ppx-70` (Apatsakayeswarar (Aaduthurai))
- `10.776,79.633`: `paadal-petra/ppx-108` (Agileswarar (Thiruvarur Araneri)), `paadal-petra/ppx-130` (Thyagarajar (Thiruvarur))
- `10.617,79.517`: `paadal-petra/ppx-121` (Sakalabhuvaneswarar (Thirumiyachur Ilankovil)), `paadal-petra/ppx-149` (Meghanathar (Thirumiyachur))
- `10.783,79.650`: `paadal-petra/ppx-153` (Vardhamaneeswarar (Thiruppugalur)), `paadal-petra/ppx-162` (Agneeswarar (Thiruppugalur))
- `15.133,78.717`: `nava-narasimha/nnr-1` (Jwala Narasimha), `nava-narasimha/nnr-2` (Ahobila Narasimha), `nava-narasimha/nnr-3` (Malola Narasimha), `nava-narasimha/nnr-4` (Krotha (Varaha) Narasimha), `nava-narasimha/nnr-5` (Karanja Narasimha), `nava-narasimha/nnr-6` (Bhargava Narasimha), `nava-narasimha/nnr-7` (Yogananda Narasimha), `nava-narasimha/nnr-8` (Chatravata Narasimha), `nava-narasimha/nnr-9` (Pavana Narasimha)
- `25.315,83.010`: `ashta-bhairava/abh-2` (Batuk Bhairav (Kamachha)), `ashta-bhairava/abh-6` (Krodh Bhairav (Kamachha))

## 9. See Also

- [`coordinate-corrections.md`](./coordinate-corrections.md) — Logged before/after fixes (`ddx-102`, `ppx-67`) & manual verification queue.
