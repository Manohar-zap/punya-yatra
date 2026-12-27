# Punya Yatra — Baseline Architecture & Risk Register

**Status:** Phase 0 Baseline (`feat/pitch-readiness-blueprint`) · **Verified:** 2026-12-27

## 1. System Overview

```mermaid
flowchart LR
  User["Browser / Mobile PWA"] --> Next["Next.js 15 App Router (Vercel bom1)"]
  Next --> Clerk["Clerk Auth (Google OAuth + privateMetadata)"]
  Next --> Geocode["/api/geocode -> OpenStreetMap Nominatim"]
  Next --> Checkin["/api/checkin (Haversine <= 10 km geofence)"]
  Next --> Progress["/api/progress (Gold/Silver bitmask sync)"]
  Next --> Leaderboard["/api/leaderboard (Gold-only ranking)"]
  Next --> OG["/api/og/[groupId] (1200x630 ImageResponse)"]
  Next --> Data["src/data/*.ts (44 circuits, 711 sites)"]
```

## 2. Actual Persistence & Data Stores

| Data | Storage Location | Visibility | Notes |
| --- | --- | --- | --- |
| Circuits & shrine catalog | Static TS bundles (`src/data/*.ts`) | Public | 44 circuits, 711 unique IDs; index order `0..632` must remain append-only to protect bitmasks. |
| Shared Google Maps lists | Static TS map (`src/data/sharedMapsLists.ts`) | Public | 37 linked `maps.app.goo.gl` lists; 7 circuits use per-site fallback links. |
| Authenticated visits, dates, notes, theme | Clerk `privateMetadata.yatra` | Private (per user) | Compact Base64 bitmasks (`b` = Gold, `u` = Silver), ~7.8 KB cap. |
| Guest location & UI preferences | Browser `localStorage` | Device-local | Read-only browsing; no visit check-ins allowed while signed out. |
| Rate-limit counters | Optional Upstash Redis REST (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) with safe in-memory `Map` fallback (`src/lib/rateLimit.ts`) | Server-side only (hashed keys) | **Fallback limitation:** when Upstash env vars are unset or unreachable, the in-memory `Map` is per serverless instance only and does not synchronize across concurrent instances or cold starts. |

## 3. API Contracts

| Endpoint | Auth | Rate Limit | Behavior |
| --- | --- | --- | --- |
| `POST /api/checkin` | Required (`401`) | `20/min/user` | Validates `siteId`, strict finite `lat`/`lng`, finite `0 < accuracy <= 5000 m`, Haversine distance `<= 10 km` (`<= 3 km` direct zone). Returns `409` on duplicate/in-flight check-ins. Sets `verifiedByGps: true` and server timestamp. |
| `DELETE /api/checkin?siteId=` | Required (`401`) | `20/min/user` | Removes either Gold or Silver visit record for `siteId`. |
| `GET /api/progress` | Required (`401`) | `60/min/user` | Expands bitmasks and returns visits, `pilgrimName`, `selectedTheme`. |
| `PUT /api/progress` | Required (`401`) | `40/min/user` | Updates preferences, notes on any visit, and creates/edits **Silver (`verifiedByGps: false`)** visits with dates clamped `2000-01-01..today`. Gold dates & verification flags are strictly locked. |
| `GET /api/leaderboard` | Optional | `40/min/user` (auth) · `15/min/IP` (anon) | Fetches up to 100 Clerk users; returns only `rank`, `name`, `avatar`, `verifiedSites`, `badgesEarned`, `theme`, `isCurrentUser`. Ranks strictly by Gold visits/badges. |
| `GET /api/geocode?q=` | Optional | `45/min/user` (auth) · `20/min/IP` (anon) | Proxies Nominatim search (`2..120` chars), caches 1 h (`s-maxage=3600`). |
| `GET /api/og/[groupId]` | Public | CDN cached | Renders `1200x630` PNG card (`gold`, `mixed`, or `silver`) with local Kangra artwork. |

### Optional Free-Tier Distributed Rate Limiting (Upstash Redis)
To enforce global rate limits across all Vercel serverless instances without adding npm dependencies or paid services:
1. Create a free Upstash Redis database (via Vercel Marketplace or Upstash Console — 10k commands/day free tier).
2. Add **server-only** environment variables in Vercel (never prefix with `NEXT_PUBLIC_`):
   - `UPSTASH_REDIS_REST_URL` (`https://...upstash.io`)
   - `UPSTASH_REDIS_REST_TOKEN`
3. Redeploy. `src/lib/rateLimit.ts` activates Upstash automatically via atomic `INCR` + `PEXPIRE NX` + `PTTL` REST pipeline calls (`1500 ms` timeout) and falls back safely to in-memory limiting if unreachable.

## 4. Known Baseline Gaps & Risk Register

| Risk / Gap | Severity | Target Phase | Mitigation Plan |
| --- | --- | --- | --- |
| In-memory rate limiter resets across cold starts / instances | Medium | Phase 5 | Move to shared backing store (e.g., Upstash Redis) if abuse or traffic grows. |
| Clerk `getUserList({ limit: 100 })` ceiling on leaderboard | Medium | Phase 5 | Migrate leaderboard/user progress index to Postgres once active users approach 100. |
| Single large UI orchestrator (`PunyaYatraApp.tsx`, ~1,800 lines) | Medium | Phase 2–3 | Refactor incrementally into focused tab/modal hooks while preserving existing behavior. |
| Cross-circuit places duplicated per circuit (25 overlap clusters) | Medium | Phase 1–2 | Introduce canonical `placeId` mapping alongside existing site IDs (never break bitmasks). |
| 7 circuits lack shared Google Maps lists | Low | Phase 2 | Create/reconcile remaining 7 lists or keep explicit fallback messaging. |
| No automated account export / deletion UI | Medium | Phase 5 | Add JSON export and explicit account-deletion flow. |
| No formal backup/restore drill for Clerk metadata | Medium | Phase 5 | Document export job + restore drill before public scaling. |
| Browser GPS is not cryptographic proof of physical presence | High (wording) | Phase 1 (done) | Use accurate, transparent language across UI, docs, and privacy policy. |
| Vercel Deployment Protection (`vercel_authentication`) enabled | Info | Release gate | Disable in Vercel settings before public launch / OG crawler tests. |
| GitHub repository visibility (`public` vs `private`) | Info | Owner decision | Switch to Private if source code should not be cloneable by others. |
