# Punya Yatra — Verified Feature Status Matrix

Every feature below is classified strictly from **inspected source code and test/build evidence** (never assumed from README claims).

| Feature | Status | Evidence / Files | Known Gap or Limitation |
| --- | --- | --- | --- |
| 10 Dynamic Deity Themes (`data-theme`) | **Working** | `src/lib/themes.ts`, `src/app/globals.css`, `DeitySelectorScreen.tsx` | None known |
| 44 Circuits / 711 Site Records | **Working (Audit Ongoing)** | `src/data/*.ts`, `scripts/audit-data.mjs` | `711` lack inline `sources[]`; `2` rural pins (`ppx-16`/`ppx-70`) need field survey |
| 44 Unique `16:9` Kangra/Pahari Paintings | **Working** | `public/images/*.jpg` (`0` missing verified) | Attribution catalog planned in Release 2 |
| Google Sign-In (Clerk) + Read-Only Guest Mode | **Working** | `src/middleware.ts`, `AuthModal.tsx`, `storage.ts` | Deployment Protection currently gates external visitors |
| Cloud Progress Sync (Base64 Bitmasks) | **Working** | `compactProgress.ts`, `/api/progress` | ~7.8 KB Clerk metadata cap; per-instance lock only until DB/Redis |
| GPS Proximity Check-In (`3 km` / `10 km`) | **Working (Hardened)** | `checkinValidation.ts`, `/api/checkin`, `GpsVerifyModal.tsx` | Device-reported location only (not proof of temple entry); cross-instance lock pending |
| Gold / Mixed / Silver Auto-Assigned Seals | **Working** | `trust.ts`, `BadgeCanvas.ts`, `BadgeShareModal.tsx` | Auto-assigned; no manual tier selection |
| OG Preview Cards (`/share/[groupId]`, `/api/og/[groupId]`) | **Implemented (Blocked by SSO)** | `share/[groupId]/page.tsx`, `api/og/[groupId]/route.tsx` | Crawlers hit Vercel SSO wall while Deployment Protection is ON |
| 37 Shared Google Maps Lists | **Working (`37/37` HTTP OK)** | `sharedMapsLists.ts`, `docs/reports/maps-reconciliation.md` | `7` older circuits use per-site fallback; 1 Maps pin has vandalized external title |
| Mobile Swipe-Back History Stack | **Working** | `PunyaYatraApp.tsx`, `GroupDetailModal.tsx` | Automated E2E test pending (Release 5) |
| Global Discovery Search & Filters | **Working** | `DiscoveryView.tsx`, `src/lib/catalog.ts` | No regional-script alias index yet |
| Yatra Planner (SVG Straight-Line Map, Save, Share) | **Working** | `YatraPlannerView.tsx`, `yatraPlanner.ts` | Straight-line Haversine only (no road distance/time API); plans stored locally |
| Circuit Heritage & Sources Drawer | **Working (13 Major Circuits)** | `src/data/heritage.ts`, `GroupDetailModal.tsx` | Remaining 31 circuits need sourced heritage write-ups (Release 2–3) |
| Deduplicated Progress Dashboard & JSON Export | **Working** | `ProgressDashboard.tsx`, `canonicalPlaces.ts` | Cross-device saved plans & account-deletion API pending (Release 4) |
| Community Correction Draft Download | **Partial (Local Draft Only)** | `ProgressDashboard.tsx` | No server-side moderation queue or reviewer dashboard yet (Release 3) |
| Active Pilgrim Leaderboard (`Opt-Out` Supported) | **Working (Capped at 100)** | `/api/leaderboard`, `PunyaYatraApp.tsx` | Hard Clerk `limit: 100` cap — **not** global beyond 100 accounts (Release 4) |
| Distributed Rate Limiting (Upstash REST) | **Ready (Fallback Active)** | `src/lib/rateLimit.ts` | Falls back to per-instance memory until Upstash env vars are added |
| Automated Unit & Data Audit Tests | **Working** | `tests/unit/*.test.mjs`, `scripts/audit-data.mjs` | No ESLint or Playwright E2E suite yet |
