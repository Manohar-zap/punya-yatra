# Coordinate Corrections & Provenance Log

All coordinate updates are explicitly logged here (zero silent edits). Existing site IDs and array positions are preserved so existing user progress bitmasks remain 100% intact.

## 2026-12-27 — Milestone 1 Data Integrity Audit

| Site ID | Site Name | Previous Coordinates | Corrected Coordinates | Drift Corrected | Reason & Reference | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| `ddx-102` | Thiruvaaipadi (Aayarpadi) - Sri Navamohana Krishna Perumal Temple (`divya-desams`) | `27.35009, 80.48331` | `27.45, 77.717` | **~274 km** | Previous coordinates duplicated `ddx-97` (Naimisaranyam, Sitapur, UP). Updated to Gokul, Mathura district, UP (matches `krs-3` Gokul). Reference: Wikipedia *Gokul*, *108divyadesam.co.in*. | `approximate` (town/temple-locality pin; refine to exact sanctum entrance in Milestone 2/3) |
| `ppx-67` | Agneeswarar (Thirukkattupalli) (`paadal-petra`) | `11.0833, 79.25` | `10.8443, 78.9565` | **~42 km** | Previous pin duplicated `ppx-45` (Keezhai Thirukkattupalli, Nagapattinam). Updated to Melai Thirukkattupalli town, Budalur taluk, Thanjavur district. Reference: GeoNames / Wikipedia *Thirukattupalli*. | `approximate` (town pin; refine to exact entrance in Milestone 2/3) |
| `ppx-45` | Aranyeswarar (Keezhai Thirukkattupalli) (`paadal-petra`) | `11.0833, 79.25` | `11.16, 79.81` | **~62 km** | Previous pin pointed far inland; updated to Keezhai Thirukkattupalli near Tiruvengadu, Mayiladuthurai district (district updated from Nagapattinam following district bifurcation). | `approximate` |
| `nnr-1` .. `nnr-9` | Nava Narasimha shrines (`nava-narasimha`, Ahobilam) | All 9 at `15.1333, 78.7167` | 9 individual Wikimedia/temple-area pins (`15.1080–15.1360`, `78.6660–78.7520`) | Up to **~5.5 km** | Replaced single Ahobilam town-center pin with distinct coordinates for Jwala, Ahobila, Malola, Krotha/Varaha, Karanja, Bhargava, Yogananda, Chatravata, and Pavana shrines. | `verified_complex` / `approximate` |
| `ppx-273`, `ppx-274`, `ppx-276` | Pashupatinath (Kathmandu), Indraneela Parvatham, Mount Kailash (`paadal-petra`) | `country: "India"` (erroneous suffix) | `country: "Nepal"` / `"Nepal/India (Disputed)"` / `"Tibet (China)"` | Country-label fix | Caught by Yatra Planner cross-border unit test — removed erroneous `, India` suffix so cross-border transit notices work accurately. | `reviewed` (`ppx-274` remains `disputed` / `approximate`) |

## Previously Fixed Corrections (Baseline History)
- `jyo-10` & `pd-4` (`Nageshwar`): updated to `22.3359, 69.0869` (~12.3 km drift)
- `ddx-101` (`Thiru Vadamathura`): updated to `27.5047, 77.6698` (~278.2 km drift)
- `Shri Shail` (`shakti-peethas`): updated to `24.865, 91.8756` (~39.2 km drift)
- 8 additional `paadal-petra` town-drift corrections recorded prior to Milestone 1.

## Verified Co-Located or Disputed Coordinates (Intentionally Kept, Explicitly Tagged)
| Site ID | Site Name | Current Coordinates | Status & Explanation |
| --- | --- | --- | --- |
| `ppx-274` | Kailasanathar (Indraneela Parvatham) | `30, 82` | **Disputed / symbolic Himalayan peak.** Traditional Tamil *Tevaram* sources diverge between Uttarakhand (Neelkanth peak facing Badrinath) and Nepal (Kathmandu region). Deliberately kept as approximate rather than inventing a single temple pin. |
| `abh-2`, `abh-6` | Batuk Bhairav & Krodh Bhairav (Kamachha, Kashi) | `25.315, 83.01` | **Verified neighborhood cluster.** Krodh/Krodhan Bhairav is enshrined at/adjacent to Kamakhya Devi premises on Kamachha Road, steps from Batuk Bhairav. |
| `ppx-108`, `ppx-130` | Agileswarar (Thiruvarur Araneri) & Thyagarajar (Thiruvarur) | `10.7761, 79.6335` | Co-located shrines within the same Thiruvarur temple complex. |
| `ppx-121`, `ppx-149` | Sakalabhuvaneswarar (Ilankovil) & Meghanathar (Thirumiyachur) | `10.6167, 79.5167` | Co-located shrines within the Thirumiyachur complex. |
| `ppx-153`, `ppx-162` | Vardhamaneeswarar & Agneeswarar (Thiruppugalur) | `10.7833, 79.65` | Adjacent/co-located shrines (district label split `Thiruvarur` / `Nagapattinam` — verify post-bifurcation boundary on-ground). |

## Remaining Items Requiring Manual Entrance-Pin Survey
| Site ID | Site Name | Current Coordinates | Issue |
| --- | --- | --- | --- |
| `ppx-16`, `ppx-70` | Baluganathar (Thiruvaiyapadi) & Apatsakayeswarar (Aaduthurai) | `11.0167, 79.4667` | Two distinct rural Thanjavur villages near Thiruppanandal/Thirumangalakudi (~2–5 km apart); exact entrance pins pending field/OSM survey. |
