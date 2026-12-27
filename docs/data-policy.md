# Punya Yatra — Data, Privacy & Security Policy (Internal Alignment)

**Status:** Phase 0/1 Alignment · **Verified Against Code:** 2026-12-27

## 1. Actual Data Flows

| Flow | Client -> Server | Stored / Retained | Publicly Exposed? |
| --- | --- | --- | --- |
| Guest browsing | Static assets only | Browser `localStorage` (last location, theme) | No |
| Location search (`GET /api/geocode`) | Search text `q` (`2..120` chars) proxied to Nominatim | Cached at edge up to 1 h (no user ID attached) | No |
| Nearby distance ranking | Browser Geolocation API -> local Haversine math | Not sent to server | No |
| Live shrine check-in (`POST /api/checkin`) | `siteId`, `lat`, `lng`, `accuracy` sent over HTTPS for server-side geofence validation | **Coordinates are discarded after validation**; only `siteId`, `visitedAt` (ISO), and `verifiedByGps: true` bit are saved in Clerk `privateMetadata` | No |
| Past/Silver visit (`PUT /api/progress`) | `siteId`, clamped date (`2000-01-01..today`), optional note (`<= 140` chars) | Stored in Clerk `privateMetadata` under `u` bitmask (`verifiedByGps: false`) | No |
| Leaderboard (`GET /api/leaderboard`) | None (server reads Clerk `privateMetadata`) | No new storage | Only `rank`, `name`, `avatar`, `verifiedSites`, `badgesEarned`, `theme` |
| Share link (`/share/[groupId]`, `/api/og/[groupId]`) | Query params `done`, `name`, `theme`, `tier` (sanitized & clamped) | Edge/CDN image cache | Only what the user deliberately shares |

## 2. GPS Check-In Integrity Wording

- A browser GPS reading is **evidence of device-reported coordinates at check-in time** — it is **not** cryptographic proof of a person's physical presence or religious participation.
- Low GPS accuracy (`> 5000 m`) is treated as **inconclusive**, never as misconduct.
- Past/self-logged visits (`Silver`) stay visibly distinct from live location checks (`Gold`) and are excluded from the leaderboard.

## 3. Security Test Matrix (Baseline vs Target)

| Test Case | Automated Coverage | Status |
| --- | --- | --- |
| Coordinates just inside/outside 3 km & 10 km radii | `tests/unit/core.test.mjs` | Covered (unit) |
| Invalid/NaN/out-of-range coordinates rejected | `src/lib/validation/pilgrimageSchema.ts` + `checkin/route.ts` | Covered |
| Duplicate IDs, missing fields, orphan Maps keys | `scripts/audit-data.mjs` + `tests/unit/core.test.mjs` | Covered |
| Bitmask round-trip & Gold precedence over Silver | `tests/unit/core.test.mjs` | Covered |
| Seal tier auto-assignment (`gold` / `mixed` / `silver`) | `tests/unit/core.test.mjs` | Covered |
| Unauthorized / cross-user access & replay checks | Clerk `auth()` + server-locked Gold flags | Planned integration suite (Phase 5) |
| Account data export & self-service deletion UI | Pending | Planned (Phase 5) |
| Leaderboard opt-out toggle | Pending | Planned (Phase 5) |
| Permission denied, timeout, poor signal UX | Manual verified in `GpsVerifyModal.tsx` | Planned E2E suite (Phase 5) |

## 4. Retention Policy (Current & Planned)

- Raw check-in coordinates: **0 seconds** retained (used in-memory solely to compute distance).
- Reflections, visits, display name, theme: retained until the user removes them or requests account deletion.
- Analytics: cookie-free aggregate metrics via Vercel Web Analytics.
