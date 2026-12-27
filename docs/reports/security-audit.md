# Punya Yatra — Security Audit Report

**Branch:** `main` · **Release:** 1 (Security & Integrity) · **Date:** 2026-12-27

## Security Controls Verified

| Control | Status | Details & Evidence |
| --- | --- | --- |
| Strict GPS coordinate & accuracy validation | **Verified (Pass)** | Rejects coerced strings/booleans/null, `NaN`, `Infinity`, `(0,0)`, missing/zero/negative accuracy (`400`), and `accuracy > 5000 m` (`422`). Covered by `tests/unit/checkin.test.mjs`. |
| Server-side distance & anti-spoofing | **Verified (Pass)** | Distance computed strictly server-side using `haversineKm`; ignores client-supplied `verifiedByGps`, `visitedAt`, `distanceKm`, `directZone`. `PUT /api/progress` strictly locks Gold dates/flags. |
| Duplicate & replay check-in protection | **Verified (Pass)** | Existing Gold record returns `409 Conflict` without overwriting timestamp; per-instance `inFlightCheckins` blocks simultaneous double-submits. |
| Concurrent user metadata mutex | **Active (Upstash Redis `bom1`)** | `withUserLock(userId, fn)` in `src/lib/userLock.ts` reads `UPSTASH_REDIS_REST_*` or Vercel's `KV_REST_API_*` and enforces cross-instance atomic locking (`SET NX PX` + compare-and-delete Lua `EVAL`), returning HTTP `409` on `LOCK_TIMEOUT`. Live verified `PING → PONG`. |
| API rate limiting (`POST`/`DELETE`/`GET`/`PUT`) | **Active (Upstash Redis `bom1`)** | `checkDistributedRateLimit()` protects all 4 API routes using live Upstash Redis (`KV_REST_API_URL` / `KV_REST_API_TOKEN`, Mumbai `bom1`, hashed SHA-256 keys, `x-vercel-forwarded-for` preference, HTTP `429` + `Retry-After`). Safe in-memory fallback retained only if Redis is unreachable. |
| `/api/og/[groupId]` rate limiting | **Intentionally CDN-Cached** | Uses `s-maxage=86400` edge caching instead of IP 429 so WhatsApp/Discord/X preview crawlers sharing IPs are never falsely blocked. |
| Zero PII exposure in public APIs / OG | **Verified (Pass)** | Emails, Clerk IDs, raw GPS coordinates, and private notes never appear in `/api/leaderboard`, `/api/og`, `/share`, or logs. Opted-out users (`h === 1`) are filtered out server-side. |
| Client storage isolation | **Hardened (Release 1)** | `src/lib/storage.ts` strips `visits`, `pilgrimName`, and `hideFromLeaderboard` in Guest Mode and preserves `hideFromLeaderboard` for signed-in users. |
| Security HTTP headers | **Hardened (Release 1)** | `HSTS preload`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP: same-origin-allow-popups`, `CORP: cross-origin` on `/api/og/*`, `poweredByHeader: false`, `productionBrowserSourceMaps: false`, enforced minimal CSP **plus** full `Content-Security-Policy-Report-Only` for safe validation. |
| Repository visibility & secrets | **Action Needed (Medium/High)** | `git grep` found zero committed secrets; `.env*` & `.vercel` are gitignored. However, `Manohar-zap/punya-yatra` is currently **Public** — switch to **Private** if source code should not be cloneable. |

## Residual Risk & Limitations
1. **Browser GPS is not unforgeable:** A modified device/browser can spoof reported coordinates. Documentation and UI accurately describe check-ins as *device-reported proximity verification*, never proof of physical entry or darshan.
2. **In-memory fallback limitations:** Without `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`, both rate limits and `withUserLock` apply **per serverless instance only**. They are **not** globally distributed across concurrent Vercel instances.
3. **CSP enforcement staged safely:** The full multi-directive policy ships as `Content-Security-Policy-Report-Only` first so Clerk, Google OAuth, and Vercel Analytics flows can be verified in browser DevTools before promoting to hard enforcement (prevents accidental auth lockouts).
