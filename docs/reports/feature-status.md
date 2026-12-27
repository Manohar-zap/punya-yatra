# Punya Yatra — Verified Feature Status Matrix

Every feature below is classified strictly from **inspected source code and test/build evidence** (never assumed from README claims).

| Feature | Status | Evidence / Files | Known Gap or Limitation |
| --- | --- | --- | --- |
| 10 Dynamic Deity Themes (`data-theme`) | **Working** | `src/lib/themes.ts`, `src/app/globals.css`, `DeitySelectorScreen.tsx` | None known |
| 44 Circuits / 711 Site Records | **Working (Sourced at Circuit Level)** | `src/data/*.ts`, `src/lib/catalog.ts`, `scripts/audit-data.mjs` | All `711/711` resolve traceable circuit-level HTTPS sources (`sourceScope: "circuit"`); `2` rural pins (`ppx-16`/`ppx-70`) need field survey; `ppx-274` remains marked disputed |
| 44 Unique `16:9` Kangra/Pahari Paintings | **Working** | `public/images/*.jpg` (`0` missing verified) | Attribution catalog planned in Release 2 |
| Google Sign-In (Clerk) + Read-Only Guest Mode | **Working** | `src/middleware.ts`, `AuthModal.tsx`, `storage.ts` | Deployment Protection currently gates external visitors |
| Cloud Progress Sync (Neon Postgres + Clerk Mirror) | **Working (Live Free Tier)** | `src/lib/db.ts`, `src/lib/pilgrimStore.ts`, `docs/db/schema.sql`, `/api/progress` | Neon Serverless Postgres (`sin1`, 1 GB free) removes the 8 KB Clerk metadata cap; auto-migrates existing Clerk metadata per user on first access |
| GPS Proximity Check-In (`3 km` / `10 km`) | **Working (Hardened)** | `checkinValidation.ts`, `/api/checkin`, `userLock.ts`, `GpsVerifyModal.tsx` | Device-reported location only (not proof of temple entry); Upstash env vars needed for cross-instance lock |
| Gold / Mixed / Silver Auto-Assigned Seals | **Working** | `trust.ts`, `BadgeCanvas.ts`, `BadgeShareModal.tsx` | Auto-assigned; no manual tier selection |
| OG Preview Cards (`/share/[groupId]`, `/api/og/[groupId]`) | **Implemented (Blocked by SSO)** | `share/[groupId]/page.tsx`, `api/og/[groupId]/route.tsx` | Crawlers hit Vercel SSO wall while Deployment Protection is ON |
| 37 Shared Google Maps Lists | **Working (`37/37` HTTP OK)** | `sharedMapsLists.ts`, `docs/reports/maps-reconciliation.md` | `7` older circuits use per-site fallback; 1 Maps pin has vandalized external title |
| Mobile Swipe-Back History Stack | **Working** | `PunyaYatraApp.tsx`, `GroupDetailModal.tsx` | Automated E2E test pending (Release 5) |
| Global Discovery Search & Filters | **Working** | `DiscoveryView.tsx`, `src/lib/catalog.ts` | No regional-script alias index yet |
| Yatra Planner | **Removed** | Removed per product direction to simplify navigation | Global tools moved to Home menu (`Discover`, `Festivals`, `Offline`, `My Badges`, `Leaderboard`) |
| Circuit Heritage & Sources Drawer | **Working (44 / 44 Circuits)** | `src/data/heritage.ts`, `GroupDetailModal.tsx` | Real HTTPS links across all 44 circuits; individual site-level archival citations still incremental |
| Deduplicated Progress Dashboard & JSON Export | **Working** | `ProgressDashboard.tsx`, `canonicalPlaces.ts` | Cross-device saved plans & account-deletion API pending (Release 4) |
| Community Correction Draft Download | **Partial (Local Draft Only)** | `ProgressDashboard.tsx` | No server-side moderation queue or reviewer dashboard yet (Release 3) |
| Active Pilgrim Leaderboard (`Opt-Out` + SQL Pagination) | **Working (Unlimited via Neon)** | `/api/leaderboard`, `src/lib/pilgrimStore.ts`, `src/lib/leaderboard.ts` | Uses partial covering index `idx_pilgrim_leaderboard` on Neon Postgres for unlimited SQL pagination + exact `ROW_NUMBER()` rank; falls back to Clerk pagination if DB has 0 rows |
| Distributed Rate Limiting (Upstash Redis `bom1`) | **Working (Live Free Tier)** | `src/lib/rateLimit.ts`, `src/lib/userLock.ts` | Connected via Vercel Marketplace (`punya-yatra-redis`, `KV_REST_API_*`); verified live `PING → PONG` |
| Festival & Temple Calendar (2027 Guide) | **Working** | `src/data/festivals.ts`, `src/lib/festivalCalendar.ts`, `FestivalCalendarView.tsx` | 28 curated observances with deity/circuit/location/month/calendar filters, real HTTPS sources, and explicit Tentative badges on lunar/seasonal dates |
| Offline Yatra Mode (SW + Cache API) | **Working** | `public/sw.js`, `src/lib/offlineYatra.ts`, `OfflineYatraView.tsx`, `GroupDetailModal.tsx` | Save/update/remove/export circuits offline with inline guide reader; never caches `/api/*` or auth data |
| Automated Unit, ESLint & Data Audit Tests | **Working** | `eslint.config.mjs`, `tests/unit/*.test.mjs`, `scripts/audit-data.mjs` | ESLint 9 (`eslint-config-next`) configured; Playwright E2E suite pending |
