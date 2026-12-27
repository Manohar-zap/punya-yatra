# Punya Yatra · पुण्य यात्रा

**Live App:** [punya-yatra-alpha.vercel.app](https://punya-yatra-alpha.vercel.app)

Punya Yatra is a serverless, Hindu-inspired pilgrimage tracking web application built to help devotees discover, navigate, verify, and celebrate sacred temple circuits across Bharat (India), Nepal, Sri Lanka, and Tibet.

> **Proprietary Notice:** This project is **All Rights Reserved**. The application is hosted exclusively at [punya-yatra-alpha.vercel.app](https://punya-yatra-alpha.vercel.app) and is **not** licensed for copying, redistribution, or self-hosting.

---

## Core Experience

### Dynamic Deity-Inspired Themes
On arrival, pilgrims select a sacred path (**Shiva Yatras**, **Vishnu Yatras**, **Brahma Yatras**, or **All Yatras**). The entire interface transforms dynamically across **10 curated themes** (`Shiva`, `Vishnu`, `Brahma`, `Shakti`, `Ganesha`, `Murugan`, `Ayyappa`, `Sacred Rivers`, `Navagraha`, and `All`) — updating color palettes, mantras, gradients, typography accents, and shareable badge art.

### 44 Sacred Circuits & 700+ Shrines
- **Classic Major All-India Lists (7):** `12 Jyotirlingas`, `Shakti Peethas` *(unified Adi + 18 Maha + 51 Shakti Peethas)*, `Char Dham`, `Chota Char Dham`, `Sapta Puri`, `Kumbh Mela Cities`, `Pancha Sarovar`
- **Shiva Circuits:** `Pancha Bhoota Sthalams`, `Pancha Kedar`, `Pancha Kailash`, `Pancharama Kshetras`, `Pancha Sabhai`, `Sapta Vidanga Sthalams`, `Ashta Veeratta Sthalams`, `Nava Kailayam`, `Pancha Ishwaram (Sri Lanka)`, `Ashta Bhairava of Kashi`, `Navabrahma Temples`, `Paadal Petra Sthalams (274+ Canon)`
- **Vishnu, Rama & Krishna Circuits:** `Divya Desams (108 Canon)`, `Swayam Vyakta Vishnu Kshetras`, `Sapta Badri`, `Pancha Ranga Kshetras`, `Nava Tirupati`, `Pancha Madhava`, `Pancha Dwarka`, `Pancha Narasimha Kshetras`, `Nava Narasimha (Ahobilam)`, `Pancha Kshetras of Odisha`, `Nalambalam`, `Ramayana Maha Circuit`, `Sri Krishna Maha Circuit`
- **Brahma, Shakti, Ganesha & Other Traditions:** `Sacred Brahma Yatras`, `Nava Durga (Kashi)`, `Chausath Yogini Temples`, `Ashta Vinayaka`, `Vidarbha Ashta Vinayaka`, `Arupadai Veedu`, `Pancha Ayyappa / Sastha`, `Major Hanuman Shrines`, `Dattatreya Peethas`, `Navagraha Temples (TN)`, `Pancha Prayag`, `Sapta Sindhu (7 Sacred Rivers)`

When filtering by a deity, pure-match lists are prioritized at the top, followed by partial shared circuits ordered by match ratio.

### Classical Kangra & Pahari Miniature Art
Every single circuit (`44 / 44`) features unique, full-bleed `16:9` artwork inspired by **Kangra / Pahari and classical Indian miniature painting** traditions — zero stock photos, zero duplicate thumbnails, and consistent `16:9` framing so deity faces and central subjects stay intact on both desktop and mobile.

### Location Finder & 1-Click Google Maps Lists
- Enter any city or address (powered by a server-side, rate-limited geocoding proxy) or use live device GPS to rank temples and sacred lakes by exact Haversine distance.
- Once confirmed, the location bar collapses into a clean pill to keep the browsing view uncluttered.
- **37 curated, view-only Google Maps shared lists** across **44 circuits** (`7` older circuits currently use per-site Google Maps links & copy fallback; see [`docs/reports/baseline-audit.md`](./docs/reports/baseline-audit.md)).

### Live Location Check-Ins & Integrity
- Checking in at a shrine requests a **fresh, high-accuracy browser GPS reading** (never cached coordinates).
- Distance checks run **server-side** using Haversine geofencing (`3 km` direct zone, `10 km` accepted check-in radius, `5 km` max accuracy threshold).
- Browser GPS reflects **device-reported coordinates at check-in time** — it is **not** cryptographic proof of physical presence. Low-accuracy readings are treated as inconclusive rather than misconduct.
- Raw check-in coordinates are discarded immediately after distance validation and are never stored or logged.
- If live GPS fails or you are outside the `10 km` radius, an optional **Log Past Visit (Silver Seal)** flow appears so pilgrims can honestly record earlier visits with their real date (`2000-01-01` to today).

### 3-Tier Circular Achievement Seals & Social Sharing
Every circuit awards a procedural, high-resolution **circular medallion seal** rendered in **IG Story (`9:16`, `1080×1920`)** and **IG Post (`1:1`, `1080×1080`)** PNG formats using an aspect-preserving center crop so the deity artwork is never distorted.

Seal tiers are **automatically assigned** based on real visit history (never manually selectable):
- **✦ Gold Seal:** 100% live GPS-verified visits. Dates are locked server-side.
- **✦ Gold • Silver Seal:** Mixed journey combining live GPS check-ins and past visits — crafted with a **royal gold outer border and brushed sterling silver inner ring & typography**.
- **◇ Silver Seal:** Past/remembered visits with editable dates.

Sharing unlocks from **1+ visited site** (milestone share) through full completion, and includes:
- Native Web Share API & high-resolution PNG download
- Pre-formatted captions & hashtags
- Dynamic shareable preview pages (`/share/[groupId]`) with server-rendered **`1200×630` Open Graph cards** (`/api/og/[groupId]`) for WhatsApp, Discord, X (Twitter), and Instagram Story link stickers

### Global Pilgrim Leaderboard
A privacy-preserving leaderboard ranks active pilgrims by **Gold (live GPS-verified) badges earned**, then total GPS-verified shrines. Self-logged Silver visits do not inflate leaderboard rankings.

### Cloud Sync & Mobile-First PWA Design
- **Guest Mode:** Full read-only browsing of all 44 circuits and shrine lists without signing in.
- **Google Sign-In (Clerk):** Required for check-ins, reflections, cloud sync across mobile & desktop, leaderboard participation, and badge sharing. Progress is stored using compact Base64 bitmasks (`Gold` and `Silver` stored independently) inside private server metadata.
- **Mobile Polish:** Full safe-area viewport support, horizontal swipe tab rail, bottom-sheet modals, hidden scrollbars, scroll-lock while modals are open, and a unified **history back-stack** so Android/iOS swipe-back steps cleanly out of overlays, sub-views, and tabs instead of closing the site.

---

## Architecture Overview

- **Framework:** Next.js `15` (App Router, serverless deployment on Vercel — Mumbai `bom1` region)
- **Authentication:** Clerk OAuth (Google Sign-In) with middleware session protection
- **Styling:** Tailwind CSS v4 with CSS custom property deity themes (`data-theme`)
- **Typography:** *Yatra One*, *Tiro Devanagari Sanskrit*, and *Plus Jakarta Sans*
- **Media & Cards:** Procedural HTML5 `<canvas>` badge engine + Node-runtime `ImageResponse` OG generator
- **API Endpoints:**
  - `/api/checkin` — Authenticated, rate-limited, server-side GPS geofence verification & removal
  - `/api/progress` — Authenticated, rate-limited cloud sync (locks Gold dates & prevents spoofing)
  - `/api/leaderboard` — Rate-limited, privacy-safe Gold-only ranking feed
  - `/api/geocode` — Rate-limited location search proxy with input sanitization
  - `/api/og/[groupId]` — Dynamic Open Graph PNG generator

---

## Security & Privacy Highlights

- **Server-Side Integrity:** Clients can never mark a visit as GPS-verified or alter the timestamp of a Gold check-in.
- **Rate Limiting:** All API routes enforce sliding-window rate limits against burst abuse.
- **Hardened HTTP Headers:** HSTS (`preload`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic disabled, geolocation scoped to `self`), `Cross-Origin-Opener-Policy`, `X-Permitted-Cross-Domain-Policies: none`, and Content Security Policy (`frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`).
- **Source Protection:** `poweredByHeader: false` and `productionBrowserSourceMaps: false` prevent exposing framework signatures or readable source maps in production.
- **Zero PII Exposure:** Emails, Clerk user IDs, raw GPS coordinates, and private reflection notes are never exposed in public responses, the leaderboard, or browser logs.
- **Discovery, Yatra Planner & Heritage Layer:**
  - Global **Discover** tab searching across canonical names, deities, circuits, districts, states, countries, entity types (`Temple`, `Sacred City`, `River`, `Lake`, `Confluence`, `Peak / Hill`, `Waypoint`), and editorial verification statuses.
  - Flagship **Plan Yatra** tab with multi-circuit / individual shrine selection (canonical-deduplicated), straight-line SVG route map (clearly labelled Haversine, never road distance), cross-border destination separation, manual stop reordering, local save/reopen, and read-only shareable `?plan=` links.
  - **Heritage & Sources** panel inside major circuits separating religious tradition from documented history, with linked institutional references.
  - **Deduplicated Progress Dashboard** with canonical unique place counts, deity/state/country coverage, portable **JSON data export**, **leaderboard visibility opt-out**, and downloadable **community correction drafts** (`Pending Editorial Review`).
  - **Festival & Temple Calendar (2027 Guide):** Curated calendar of 28 major Hindu temple festivals, religious observances, and seasonal pilgrimage periods (`Festivals` tab), filterable by deity, temple/query, circuit, region, month, and calendar system, with real HTTPS sources and clear **Tentative / Verify Panchangam** badges on lunar and tradition-dependent dates.
  - **Offline Yatra Mode:** Download selected pilgrimage circuits (including heritage context, related festivals, temple coordinates, notes, and Google Maps links) or saved Yatra Planner itineraries for offline reading (`Offline` tab + one-tap `Save Offline` inside circuit modals). Uses a lightweight read-only Service Worker (`public/sw.js`) + Cache Storage + `localStorage` with storage stats, update detection, JSON export, and removal controls — never caching `/api/*` endpoints or private auth data.
- **Legal & Governance Docs:** Includes `/privacy` and `/terms` pages plus internal blueprint documentation:
  - [`docs/reports/baseline-audit.md`](./docs/reports/baseline-audit.md) — Verified 44-circuit / 711-site / 37-Maps-list reconciliation report
  - [`docs/reports/coordinate-corrections.md`](./docs/reports/coordinate-corrections.md) — Logged before/after coordinate fixes & manual review queue
  - [`docs/reports/maps-reconciliation.md`](./docs/reports/maps-reconciliation.md) — Live HTTP redirect check report (`37 / 37` linked Maps lists OK)
  - [`docs/architecture.md`](./docs/architecture.md) — Architecture, persistence, API contracts & risk register
  - [`docs/editorial-policy.md`](./docs/editorial-policy.md) — Trust labels, source hierarchy & tradition-variant rules
  - [`docs/data-policy.md`](./docs/data-policy.md) — Actual data flows, GPS retention & security test matrix
  - [`CHANGELOG.md`](./CHANGELOG.md) — Incremental branch changelog

---

## License

Copyright © 2026 **Manohar-zap / Punya Yatra**. All rights reserved. See [LICENSE](./LICENSE) for terms.
