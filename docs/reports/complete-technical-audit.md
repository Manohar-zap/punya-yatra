# Punya Yatra — Complete Technical Audit Report

**Branch Inspected:** `main` (`fa1b246`) · **Audit Date:** 2026-12-27  
**Baseline Verified:** `typecheck` PASS (`0` errors) · `test:unit` PASS (`24/24`) · `audit:data` PASS (`0` critical) · `lint` FAIL (pre-existing: `eslint` not installed)

## Findings by Severity

| ID | Severity | Area | Finding | Release Target |
| --- | --- | --- | --- | --- |
| T-01 | **Critical** | Deployment | Vercel Deployment Protection (`vercel_authentication`) is enabled on `punya-yatra`, blocking public visitors and OG crawlers (`Discord`/`X`/`WhatsApp`) until turned off in Vercel Settings. | User Action |
| T-02 | **High** | Rate Limiting / Replay | `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are not yet configured; rate limiter falls back to per-instance in-memory `Map` (not globally distributed across concurrent Vercel instances). | Release 1 (documented + ready) / User Config |
| T-03 | **High** | Concurrency | Simultaneous `POST /api/checkin` and `PUT /api/progress` calls for the same user can race on read-modify-write of `user.privateMetadata.yatra` (lost update). | **Release 1 (fixed per-instance via `withUserLock`)** · DB tx in Release 4 |
| T-04 | **High** | Scalability | `GET /api/leaderboard` fetches `limit: 100` Clerk users and scores in memory; cannot represent a true global leaderboard beyond 100 accounts. | Release 4 |
| T-05 | **High** | Tooling | `npm run lint` fails because `eslint` is referenced in `package.json` but missing from `devDependencies`. | Release 5 (or on approval) |
| T-06 | **Medium** | Security / CSP | `next.config.ts` enforces minimal CSP (`frame-ancestors`, `base-uri`, `object-src`, `form-action`) but lacks full directive coverage (`default-src`, `script-src`, `style-src`, `img-src`, `connect-src`, `font-src`, `worker-src`, `frame-src`). | **Release 1 (`Content-Security-Policy-Report-Only` added)** |
| T-07 | **Medium** | Privacy / Storage | `src/lib/storage.ts` dropped `hideFromLeaderboard` when persisting/loading `localStorage` cache, risking a brief UI state mismatch before cloud pull completes. | **Release 1 (fixed)** |
| T-08 | **Medium** | Metadata | `src/app/layout.tsx` still referenced `"27 sacred Hindu pilgrimage circuits"` instead of the actual `44` circuits. | **Release 1 (fixed)** |
| T-09 | **Medium** | Legal Accuracy | `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` lacked full disclosures for leaderboard opt-out, JSON export, third-party processors, local Yatra plan storage, and draft contributions. | **Release 1 (fixed)** |
| T-10 | **Medium** | Data Storage Ceiling | Clerk `privateMetadata` caps JSON at ~7.8 KB (`413` returned if exceeded by heavy note writers). | Release 4 |
| T-11 | **Medium** | Architecture | `src/components/PunyaYatraApp.tsx` remains ~1,800 lines; modular tabs have started splitting out (`DiscoveryView`, `YatraPlannerView`, `ProgressDashboard`). | Release 3–4 |
| T-12 | **Low** | Build Noise | Parent directory lockfile `C:\Users\zapma\package-lock.json` triggers Next.js workspace-root warning locally (does not affect Vercel builds). | Release 5 |
| T-13 | **Low** | Account Controls | No self-service account-deletion endpoint inside the app (users currently rely on Clerk account management or admin request). | Release 4 |
