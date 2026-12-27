# Changelog

## Branch: `feat/pitch-readiness-blueprint` (2026-12-27)

Implements **Phase 0 (Baseline Audit)** and **Phase 1 (Trust Foundation)** of the *Punya Yatra Product Development & Pitch-Readiness Blueprint* without breaking any existing user data or Bitmask indices.

### Added
- `scripts/audit-data.mjs` — Deterministic AST-accurate dataset & Maps-list reconciliation audit script.
- `docs/reports/baseline-audit.json` & `docs/reports/baseline-audit.md` — Verified snapshot of 44 circuits, 711 unique sites, 37/44 linked Google Maps lists, 25 cross-circuit overlap clusters, and 12 same-circuit proximity clusters.
- `docs/architecture.md`, `docs/editorial-policy.md`, `docs/data-policy.md` — Baseline architecture, risk register, trust-label taxonomy, source/rights policy, and aligned data flows.
- `src/lib/trust.ts` — Reusable `TRUST_LABELS`, `resolveSealTier()`, `CIRCUIT_SCOPE_NOTES`, and `getMapsListStatus()`.
- `src/lib/validation/pilgrimageSchema.ts` — Runtime schema & data-integrity validators (ID uniqueness, coordinates, Maps URLs, site fields).
- `tests/unit/core.test.mjs` — Automated Node test suite covering Haversine/geofence boundaries (3 km / 10 km), compact bitmask encoding/Gold precedence, seal tier auto-assignment, trust helpers, and dataset integrity gates.
- `package.json` scripts: `typecheck`, `audit:data`, `test:unit`.

### Changed
- `src/types/pilgrimage.ts` — Added non-breaking optional blueprint metadata fields (`entityType`, `canonicalName`, `alternateNames`, `coordinateConfidence`, `editorialStatus`, `expectedTraditionalCount`, `completenessStatus`, `sources`).
- `src/components/BadgeCanvas.ts` & `src/components/BadgeShareModal.tsx` — Reused `resolveSealTier()` from `src/lib/trust.ts`.
- `src/components/GpsVerifyModal.tsx` — Refined GPS wording to accurately describe device-reported location checks rather than claiming absolute/fraud-proof verification.
- `src/components/GroupDetailModal.tsx` — Surfaces tradition-aware scope/completeness notes when relevant and honest fallback wording when a circuit lacks a shared Maps list.
- `src/app/privacy/page.tsx` — Corrected GPS check-in disclosure to note coordinates are transmitted over HTTPS solely for distance validation and immediately discarded (never stored or logged).
- `README.md` — Corrected Google Maps shared list count from `38` to the audited `37 / 44`, removed overclaiming GPS wording, and linked to `docs/` audit/policy documents.

## `main` (`c489c30`, 2026-12-27)
- Rewrote `README.md` without setup/install instructions, added proprietary `LICENSE`, hardened security headers (CSP/COOP/CORP), added shared API rate limiter, and connected Vercel auto-deploys to GitHub.
