# Punya Yatra — Baseline Data & Maps Audit Report

Generated automatically by `scripts/audit-data.mjs` on **2026-12-27**.

## 1. Summary Metrics (Measured from Source Data)

| Metric | Measured Value | Status |
| --- | ---: | --- |
| Total Circuits | 44 (7 major + 37 additional) | Measured |
| Total Site Records | 711 | Measured |
| Unique Site IDs | 711 | PASS |
| Duplicate Site IDs | 0 | PASS |
| Invalid / Zero Coordinates | 0 | PASS |
| Missing Required Fields | 0 | PASS |
| Missing Artwork Files | 0 | PASS |
| Google Maps Shared Lists Linked | 37 / 44 | 7 pending |
| Orphan Maps List Keys | 0 | PASS |
| Cross-Circuit Coordinate Overlap Clusters (≤ ~110 m) | 25 | Expected candidates for canonical dedup (Phase 1+) |
| Same-Circuit Close-Coordinate Clusters | 12 | Review candidates |
| Countries / Territories Covered | 8 | Measured |

> **Important finding:** `src/data/sharedMapsLists.ts` contains **37** valid Google Maps shared list URLs (not 38 — an earlier regex matched the JSDoc comment). README and docs have been corrected to **37 / 44**.

## 2. Country / Territory Breakdown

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

## 3. Deity Category Breakdown

| Category | Site Records |
| --- | ---: |
| `shiva` | 367 |
| `vishnu` | 186 |
| `shakti` | 70 |
| `rivers` | 24 |
| `ganesha` | 16 |
| `brahma` | 12 |
| `navagraha` | 10 |
| `hanuman` | 9 |
| `murugan` | 6 |
| `dattatreya` | 6 |
| `ayyappa` | 5 |

## 4. 44-Circuit ↔ Google Maps Shared List Reconciliation Matrix

| Circuit ID | Title | Tier | Loaded Sites | Traditional / Scope Note | Countries | Maps List Status |
| --- | --- | --- | ---: | --- | --- | --- |
| `jyotirlingas` | 12 Jyotirlingas | major | 12 | 12 traditional | India | Linked |
| `shakti-peethas` | Shakti Peethas | major | 55 | 4 Adi / 18 Maha / 51–52 Shakti (consolidated) | Bangladesh, China, India, Nepal, Nepal / India, Pakistan, Pakistan-administered Kashmir, Sri Lanka | Linked |
| `char-dham` | Char Dham | major | 4 | 4 traditional | India | Linked |
| `chota-char-dham` | Chota Char Dham | major | 4 | 4 traditional | India | Linked |
| `sapta-puri` | Sapta Puri | major | 7 | 7 traditional | India | Linked |
| `kumbh-mela` | Kumbh Mela Cities | major | 4 | 4 traditional | India | Linked |
| `pancha-sarovar` | Pancha Sarovar | major | 5 | 5 traditional | China, India | Linked |
| `ashta-vinayaka` | Ashta Vinayaka | circuit | 8 | 8 traditional | India | Linked |
| `arupadai-veedu` | Arupadai Veedu | circuit | 6 | 6 traditional | India | Linked |
| `pancha-bhoota` | Pancha Bhoota Sthalams | circuit | 5 | 5 traditional | India | Linked |
| `pancha-kedar` | Pancha Kedar | circuit | 5 | 5 traditional | India | Linked |
| `pancha-prayag` | Pancha Prayag | circuit | 5 | 5 traditional | India | Linked |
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
| `ashta-veeratta` | Ashta Veeratta Sthalams | circuit | 8 | Curated / regional count | India | **Not linked (per-site links & copy fallback)** |
| `nava-kailayam` | Nava Kailayam | circuit | 9 | Curated / regional count | India | **Not linked (per-site links & copy fallback)** |
| `nava-durga` | Nava Durga (Kashi) | circuit | 9 | Curated / regional count | India | **Not linked (per-site links & copy fallback)** |
| `pancha-madhava` | Pancha Madhava | circuit | 5 | Curated / regional count | India | **Not linked (per-site links & copy fallback)** |
| `vidarbha-ashta-vinayaka` | Vidarbha Ashta Vinayaka | circuit | 8 | Curated / regional count | India | **Not linked (per-site links & copy fallback)** |
| `divya-desams` | Divya Desams (108 Canon) | circuit | 106 | 108 traditional (incl. 2 celestial realms) | India, Nepal | **Not linked (per-site links & copy fallback)** |
| `paadal-petra` | Paadal Petra Sthalams (274+ Canon) | circuit | 276 | 274–276 traditional (canon varies by edition) | India, Sri Lanka | **Not linked (per-site links & copy fallback)** |
| `ramayana-circuit` | Ramayana Maha Circuit | circuit | 9 | Curated / regional count | India, Nepal | Linked |
| `krishna-circuit` | Sri Krishna Maha Circuit | circuit | 8 | Curated / regional count | India | Linked |
| `hanuman-shrines` | Major Hanuman Shrines | circuit | 9 | Curated / regional count | India | Linked |
| `nava-narasimha` | Nava Narasimha (Ahobilam) | circuit | 9 | Curated / regional count | India | Linked |
| `pancha-ayyappa` | Pancha Ayyappa / Sastha | circuit | 5 | Curated / regional count | India | Linked |
| `datta-peethas` | Dattatreya Peethas | circuit | 6 | Curated / regional count | India | Linked |
| `ashta-bhairava` | Ashta Bhairava of Kashi | circuit | 8 | Curated / regional count | India | Linked |
| `sapta-sindhu` | Sapta Sindhu (7 Sacred Rivers) | circuit | 7 | Curated / regional count | India | Linked |
| `pancha-kshetras-odisha` | Pancha Kshetras of Odisha | circuit | 5 | Curated / regional count | India | Linked |
| `brahma-yatras` | Sacred Brahma Yatras | circuit | 12 | Curated / regional count | India | Linked |

## 5. Unlinked Circuits (7 of 44)

- **Ashta Veeratta Sthalams** (`ashta-veeratta`) — 8 sites
- **Nava Kailayam** (`nava-kailayam`) — 9 sites
- **Nava Durga (Kashi)** (`nava-durga`) — 9 sites
- **Pancha Madhava** (`pancha-madhava`) — 5 sites
- **Vidarbha Ashta Vinayaka** (`vidarbha-ashta-vinayaka`) — 8 sites
- **Divya Desams (108 Canon)** (`divya-desams`) — 106 sites
- **Paadal Petra Sthalams (274+ Canon)** (`paadal-petra`) — 276 sites

## 6. Top Cross-Circuit Canonicalization Candidates (Same ~110 m Coordinate)

These represent real sacred places shared across multiple circuits (e.g., Rameswaram, Somnath, Varanasi, Kedarnath) — ideal first candidates for the canonical place graph:

| Rounded Coordinate | Occurrences | Circuits / Records |
| --- | ---: | --- |
| `30.745,79.491` | 5 | `char-dham`: Badrinath Temple; `chota-char-dham`: Badrinath Temple; `sapta-badri`: Badrinath; `swayam-vyakta-vishnu`: Badrinath; `divya-desams`: Thiruvadhari Ashramam (Badrinath) - Sri Badri Narayana Perumal Temple |
| `30.735,79.067` | 4 | `jyotirlingas`: Kedarnath; `chota-char-dham`: Kedarnath Temple; `pancha-kedar`: Kedarnath; `paadal-petra`: Kedareshwarar (Kedarnath) |
| `9.288,79.317` | 4 | `jyotirlingas`: Ramanathaswamy; `char-dham`: Ramanathaswamy Temple; `paadal-petra`: Ramanathaswamy (Rameswaram); `ramayana-circuit`: Ramanathaswamy (Rameswaram) |
| `15.878,78.135` | 4 | `shakti-peethas`: Jogulamba Temple; `navabrahma-temples`: Bala Brahma Temple; `navabrahma-temples`: Swarga Brahma Temple; `navabrahma-temples`: Vira Brahma Temple |
| `19.805,85.818` | 3 | `shakti-peethas`: Bimala Temple; `char-dham`: Jagannath Temple; `pancha-kshetras-odisha`: Shankha Kshetra — Jagannath Puri |
| `22.238,68.968` | 3 | `char-dham`: Dwarkadhish Temple; `pancha-dwarka`: Dwarkadhish Temple; `krishna-circuit`: Dwarkadhish Temple (Dwarka) |
| `11.399,79.693` | 3 | `pancha-bhoota`: Nataraja Temple (Space); `pancha-sabhai`: Nataraja Temple (Kanaka Sabha); `divya-desams`: Thiruchitrakootam (Chidambaram) - Sri Govindaraja Perumal Temple |
| `25.311,83.011` | 2 | `jyotirlingas`: Kashi Vishwanath; `ashta-bhairava`: Asitang Bhairav (Varanasi) |
| `24.492,86.700` | 2 | `jyotirlingas`: Vaidyanath (Baidyanath Dham); `shakti-peethas`: Jaya Durga (Vaidyanath Dham) |
| `22.336,69.087` | 2 | `jyotirlingas`: Nageshwar; `pancha-dwarka`: Nageshwar Jyotirlinga |
| `16.074,78.868` | 2 | `shakti-peethas`: Bhramaramba Devi Temple; `paadal-petra`: Mallikarjuna (Srisailam) |
| `16.794,82.064` | 2 | `shakti-peethas`: Manikyamba Temple; `pancharama-kshetras`: Draksharamam (Bhimeswara) |
| `8.582,81.246` | 2 | `shakti-peethas`: Indrakshi (Thirukoneswaram); `pancha-ishwaram`: Koneswaram Temple |
| `30.674,81.465` | 2 | `shakti-peethas`: Manasa Shakti Peeth; `pancha-sarovar`: Manasarovar Lake |
| `27.351,80.491` | 2 | `shakti-peethas`: Lalita Devi (Naimisharanya); `swayam-vyakta-vishnu`: Naimisharanya |
| `25.318,82.974` | 2 | `sapta-puri`: Varanasi (Kashi); `ashta-bhairava`: Kaal Bhairav Temple (Kashi) |
| `29.957,78.171` | 2 | `kumbh-mela`: Haridwar (Har Ki Pauri); `sapta-sindhu`: Ganga (Har Ki Pauri, Haridwar) |
| `10.854,78.705` | 2 | `pancha-bhoota`: Jambukeswarar (Water); `paadal-petra`: Jambukeswarar (Thiruvanaikkaval) |
| `10.925,79.790` | 2 | `navagraha-tn`: Thirunallar (Saturn); `sapta-vidanga`: Dharbaranyeswarar (Naga Vidangar) |
| `10.863,78.690` | 2 | `pancha-ranga`: Antya Ranga – Ranganathaswamy; `swayam-vyakta-vishnu`: Srirangam Ranganathaswamy |
| `10.877,78.703` | 2 | `divya-desams`: Thirukkarambanoor - Sri Purushothaman Perumal Temple; `brahma-yatras`: Uttamar Kovil (Trimurti Shrine) |
| `12.848,79.700` | 2 | `divya-desams`: Thiru Nilathingal Thundam - Sri Nilathingal Thundathan Perumal Temple; `paadal-petra`: Ekambareswarar (Kanchipuram) |
| `27.505,77.670` | 2 | `divya-desams`: Thiru Vadamathura (Govardhanesan) - Sri Govardhana Nesa Perumal Temple; `krishna-circuit`: Krishna Janmabhoomi (Mathura) |
| `15.352,76.471` | 2 | `ramayana-circuit`: Kishkindha / Anjanadri (Hampi); `hanuman-shrines`: Anjanadri Hill (Hampi) |
| `29.960,76.830` | 2 | `krishna-circuit`: Brahma Sarovar (Kurukshetra); `brahma-yatras`: Brahma Sarovar (Kurukshetra) |

## 7. Same-Circuit Close-Coordinate Review Candidates

- `15.878,78.135`: `shakti-peethas/sp-jogulamba` (Jogulamba Temple), `navabrahma-temples/nb-1` (Bala Brahma Temple), `navabrahma-temples/nb-2` (Swarga Brahma Temple), `navabrahma-temples/nb-7` (Vira Brahma Temple)
- `15.879,78.135`: `navabrahma-temples/nb-3` (Padma Brahma Temple), `navabrahma-temples/nb-4` (Taraka Brahma Temple), `navabrahma-temples/nb-9` (Garuda Brahma Temple)
- `15.879,78.136`: `navabrahma-temples/nb-5` (Arka Brahma Temple), `navabrahma-temples/nb-8` (Vishwa Brahma Temple)
- `25.311,83.010`: `nava-durga/nd-7` (Kalaratri Devi), `nava-durga/nd-8` (Mahagauri (Annapurna))
- `27.350,80.483`: `divya-desams/ddx-97` (Thiru Naimisaranyam - Sri Devaraja Perumal Temple), `divya-desams/ddx-102` (Thiruvaaipadi (Aayarpadi) - Sri Navamohana Krishna Perumal Temple)
- `11.017,79.467`: `paadal-petra/ppx-16` (Baluganathar (Thiruvaiyapadi)), `paadal-petra/ppx-70` (Apatsakayeswarar (Aaduthurai))
- `11.083,79.250`: `paadal-petra/ppx-45` (Aranyeswarar (Thirukkattupalli)), `paadal-petra/ppx-67` (Agneeswarar (Thirukkattupalli))
- `10.776,79.633`: `paadal-petra/ppx-108` (Agileswarar (Thiruvarur Araneri)), `paadal-petra/ppx-130` (Thyagarajar (Thiruvarur))
- `10.617,79.517`: `paadal-petra/ppx-121` (Sakalabhuvaneswarar (Thirumiyachur Ilankovil)), `paadal-petra/ppx-149` (Meghanathar (Thirumiyachur))
- `10.783,79.650`: `paadal-petra/ppx-153` (Vardhamaneeswarar (Thiruppugalur)), `paadal-petra/ppx-162` (Agneeswarar (Thiruppugalur))
- `15.133,78.717`: `nava-narasimha/nnr-1` (Jwala Narasimha), `nava-narasimha/nnr-2` (Ahobila Narasimha), `nava-narasimha/nnr-3` (Malola Narasimha), `nava-narasimha/nnr-4` (Krotha (Varaha) Narasimha), `nava-narasimha/nnr-5` (Karanja Narasimha), `nava-narasimha/nnr-6` (Bhargava Narasimha), `nava-narasimha/nnr-7` (Yogananda Narasimha), `nava-narasimha/nnr-8` (Chatravata Narasimha), `nava-narasimha/nnr-9` (Pavana Narasimha)
- `25.315,83.010`: `ashta-bhairava/abh-2` (Batuk Bhairav (Kamachha)), `ashta-bhairava/abh-6` (Krodh Bhairav (Kamachha))

## 8. Limitations

- This audit validates structural integrity, ID uniqueness, coordinate ranges, artwork presence, and Maps-list mapping.
- It does **not** yet independently verify every historical citation, temple timing, or on-ground pin accuracy against primary institutional sources (tracked in `docs/editorial-policy.md`).
- Google Maps shared-list URLs are not re-fetched during offline builds; periodic live link checks remain recommended.
