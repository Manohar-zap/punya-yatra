# Coordinate Corrections & Provenance Log

All coordinate updates are explicitly logged here (zero silent edits). Existing site IDs and array positions are preserved so existing user progress bitmasks remain 100% intact.

## 2026-12-27 — Milestone 1 Data Integrity Audit

| Site ID | Site Name | Previous Coordinates | Corrected Coordinates | Drift Corrected | Reason & Reference | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| `ddx-102` | Thiruvaaipadi (Aayarpadi) - Sri Navamohana Krishna Perumal Temple (`divya-desams`) | `27.35009, 80.48331` | `27.45, 77.717` | **~274 km** | Previous coordinates duplicated `ddx-97` (Naimisaranyam, Sitapur, UP). Updated to Gokul, Mathura district, UP (matches `krs-3` Gokul). Reference: Wikipedia *Gokul*, *108divyadesam.co.in*. | `approximate` (town/temple-locality pin; refine to exact sanctum entrance in Milestone 2/3) |
| `ppx-67` | Agneeswarar (Thirukkattupalli) (`paadal-petra`) | `11.0833, 79.25` | `10.8443, 78.9565` | **~42 km** | Previous pin duplicated `ppx-45` (Keezhai Thirukkattupalli, Nagapattinam). Updated to Melai Thirukkattupalli town, Budalur taluk, Thanjavur district. Reference: GeoNames / Wikipedia *Thirukattupalli*. | `approximate` (town pin; refine to exact entrance in Milestone 2/3) |

## Previously Fixed Corrections (Baseline History)
- `jyo-10` & `pd-4` (`Nageshwar`): updated to `22.3359, 69.0869` (~12.3 km drift)
- `ddx-101` (`Thiru Vadamathura`): updated to `27.5047, 77.6698` (~278.2 km drift)
- `Shri Shail` (`shakti-peethas`): updated to `24.865, 91.8756` (~39.2 km drift)
- 8 additional `paadal-petra` town-drift corrections recorded prior to Milestone 1.

## Flagged Coordinates Requiring Manual Verification (NOT altered yet)
| Site ID | Site Name | Current Coordinates | Issue |
| --- | --- | --- | --- |
| `ppx-274` | Kailasanathar (Indraneela Parvatham) | `30, 82` | Exact integer placeholder coordinates — needs primary source verification. |
| `ppx-45` | Aranyeswarar (Keezhai Thirukkattupalli) | `11.0833, 79.25` | Approximate pin (~38 km west of Tiruvenkadu / Mayiladuthurai region); exact temple pin needed. |
| `nnr-1` .. `nnr-9` | Nava Narasimha (Ahobilam) | `15.1333, 78.7167` | All 9 shrines share the single Ahobilam locality coordinate; individual trail/shrine pins needed. |
| `abh-2`, `abh-6` | Batuk Bhairav & Krodh Bhairav (Kamachha, Kashi) | `25.315, 83.01` | Both share the same Kamachha locality coordinate; confirm exact separate temple pins. |
| `ppx-16`, `ppx-70` | Baluganathar (Thiruvaiyapadi) & Apatsakayeswarar (Aaduthurai) | `11.0167, 79.4667` | Two nearby Thanjavur villages sharing identical coordinates; verify separate temple pins. |
| `ppx-108`, `ppx-130` | Agileswarar (Thiruvarur Araneri) & Thyagarajar (Thiruvarur) | `10.7761, 79.6335` | Distinct shrines inside the same Thiruvarur complex — confirm sub-shrine coordinate policy. |
| `ppx-121`, `ppx-149` | Sakalabhuvaneswarar (Ilankovil) & Meghanathar (Thirumiyachur) | `10.6167, 79.5167` | Adjacent/co-located shrines inside the same complex — confirm sub-shrine coordinate policy. |
| `ppx-153`, `ppx-162` | Vardhamaneeswarar & Agneeswarar (Thiruppugalur) | `10.7833, 79.65` | Adjacent/co-located shrines — confirm exact pins & district label (`Thiruvarur` vs `Nagapattinam`). |
