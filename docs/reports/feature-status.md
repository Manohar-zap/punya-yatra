# Punya Yatra — Verified Feature Status Matrix

Every feature below is classified strictly from **inspected source code and test/build evidence** (never assumed from README claims).

| Feature | Status | Evidence / Files | Known Gap or Limitation |
| --- | --- | --- | --- |
| 10 Dynamic Deity Themes (`data-theme`) | **Working** | `src/lib/themes.ts`, `src/app/globals.css`, `DeitySelectorScreen.tsx` | None known |
| 44 Circuits / 711 Site Records | **Working (Sourced at Circuit Level)** | `src/data/*.ts`, `src/lib/catalog.ts`, `scripts/audit-data.mjs` | All `711/711` resolve traceable circuit-level HTTPS sources (`sourceScope: "circuit"`); `2` rural pins (`ppx-16`/`ppx-70`) need field survey; `ppx-274` remains marked disputed |
| 44 Unique `16:9` Kangra/Pahari Paintings | **Working** | `public/images/*.jpg` (`0` missing verified) | Attribution catalog planned in Release 2 |
| Google Sign-In (Clerk) + Read-Only Guest Mode | **Working** | `src/middleware.ts`, `AuthModal.tsx`, `storage.ts` | Deployment Protection currently gates external visitors |
| Cloud Progress Sync (Base64 Bitmasks) | **Working** | `compactProgress.ts`, `/api/progress` | ~7.8 KB Clerk metadata cap; per-instance lock only until DB/Redis |
| GPS Proximity Check-In (`3 km` / `10 km`) | **Working (Hardened)** | `checkinValidation.ts`, `/api/checkin`, `userLock.ts`, `GpsVerifyModal.tsx` | Device-reported location only (not proof of temple entry); Upstash env vars needed for cross-instance lock |
| Gold / Mixed / Silver Auto-Assigned Seals | **Working** | `trust.ts`, `BadgeCanvas.ts`, `BadgeShareModal.tsx` | Auto-assigned; no manual tier selection |
| OG Preview Cards (`/share/[groupId]`, `/api/og/[groupId]`) | **Implemented (Blocked by SSO)** | `share/[groupId]/page.tsx`, `api/og/[groupId]/route.tsx` | Crawlers hit Vercel SSO wall while Deployment Protection is ON |
| 37 Shared Google Maps Lists | **Working (`37/37` HTTP OK)** | `sharedMapsLists.ts`, `docs/reports/maps-reconciliation.md` | `7` older circuits use per-site fallback; 1 Maps pin has vandalized external title |
| Mobile Swipe-Back History Stack | **Working** | `PunyaYatraApp.tsx`, `GroupDetailModal.tsx` | Automated E2E test pending (Release 5) |
| Global Discovery Search & Filters | **Working** | `DiscoveryView.tsx`, `src/lib/catalog.ts` | No regional-script alias index yet |
| Yatra Planner (SVG Straight-Line Map, Save, Share, Export) | **Working** | `YatraPlannerView.tsx`, `yatraPlanner.ts` | Straight-line Haversine only (no road distance/time API); includes JSON export; plans stored locally |
| Circuit Heritage & Sources Drawer | **Working (44 / 44 Circuits)** | `src/data/heritage.ts`, `GroupDetailModal.tsx` | Real HTTPS links across all 44 circuits; individual site-level archival citations still incremental |
| Deduplicated Progress Dashboard & JSON Export | **Working** | `ProgressDashboard.tsx`, `canonicalPlaces.ts` | Cross-device saved plans & account-deletion API pending (Release 4) |
| Community Correction Draft Download | **Partial (Local Draft Only)** | `ProgressDashboard.tsx` | No server-side moderation queue or reviewer dashboard yet (Release 3) |
| Active Pilgrim Leaderboard (`Opt-Out` + Pagination) | **Working (Paginated up to 1,000)** | `/api/leaderboard`, `src/lib/leaderboard.ts`, `PunyaYatraApp.tsx` | Scans up to `1,000` Clerk accounts with 60 s cache, deterministic tie-breakers & `?page=&pageSize=` pagination; dedicated DB still needed beyond 1,000 accounts |
| Distributed Rate Limiting (Upstash REST) | **Ready (Fallback Active)** | `src/lib/rateLimit.ts` | Falls back to per-instance memory until Upstash env vars are added |
| Festival & Temple Calendar (2027 Guide) | **Working** | `src/data/festivals.ts`, `src/lib/festivalCalendar.ts`, `FestivalCalendarView.tsx` | 28 curated observances with deity/circuit/location/month/calendar filters, real HTTPS sources, and explicit Tentative badges on lunar/seasonal dates |
| Offline Yatra Mode (SW + Cache API) | **Working** | `public/sw.js`, `src/lib/offlineYatra.ts`, `OfflineYatraView.tsx`, `GroupDetailModal.tsx` | Save/update/remove/export circuits & itineraries offline with inline guide reader; never caches `/api/*` or auth data |
| Automated Unit, ESLint & Data Audit Tests | **Working** | `eslint.config.mjs`, `tests/unit/*.test.mjs`, `scripts/audit-data.mjs` | ESLint 9 (`eslint-config-next`) configured; Playwright E2E suite pending |
