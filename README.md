# Punya Yatra (पुण्य यात्रा)

A Hindu-inspired serverless pilgrimage tracker built with **Next.js (App Router)**, **Tailwind CSS v4**, and **Auth.js v5**, ready for one-click deployment on **Vercel**.

## Features
- **All Major All-India Pilgrimage Lists** (with unified `Shakti Peethas` filterable by `Adi`, `Maha`, and `51 Shakti`):
  - `12 Jyotirlingas`, `Shakti Peethas`, `Char Dham`, `Chota Char Dham`, `Sapta Puri`, `Kumbh Mela Cities`, `Pancha Sarovar`
- **Additional Sacred Circuits**: `Ashta Vinayaka`, `Arupadai Veedu`, `Pancha Bhoota Sthalams`, `Pancha Kedar`, `Pancha Prayag`, `Navagraha Temples (TN)`
- **Any-Location Proximity Finder**: Enter any city/address (via serverless OpenStreetMap Nominatim proxy at `/api/geocode`) or tap **GPS** to sort nearby sacred sites by exact Haversine distance.
- **Check-Ins & Reflections**: Track visited temples with visit dates, GPS-verified check-in tags (when within 25 km), and personal darshan notes.
- **Instagram-Shareable Achievement Badges**: Procedural HTML5 `<canvas>` generator producing high-resolution **IG Story (1080×1920)** and **IG Post (1080×1080)** PNG badges with Web Share API support, direct download, and pre-written hashtags.
- **Optional Google Sign-In**: Works out of the box in Guest Mode (`localStorage`), with Auth.js v5 stateless JWT Google OAuth ready when env vars are set (no database required).

## Deploy to Vercel
```bash
npm install
npm run build
npx vercel --prod
```

## Enable Optional Google Login
Add these environment variables in your Vercel project (or `.env.local` for local testing):
```env
AUTH_SECRET=<generate with: openssl rand -base64 32>
AUTH_GOOGLE_ID=<Google Cloud OAuth 2.0 Client ID>
AUTH_GOOGLE_SECRET=<Google Cloud OAuth 2.0 Client Secret>
```
Authorized redirect URI in Google Cloud Console:
`https://<your-vercel-domain>/api/auth/callback/google`
