import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy · Punya Yatra",
  description: "Accurate disclosures on how Punya Yatra collects, stores, and protects pilgrimage data and location privacy.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold mb-6 hover:underline"
        style={{ color: "var(--accent-2)" }}
      >
        ← Back to Punya Yatra
      </Link>

      <div className="temple-card rounded-3xl p-6 sm:p-10 space-y-6">
        <div>
          <p className="font-sanskrit text-sm" style={{ color: "var(--accent-2)" }}>
            गोपनीयता नीति
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-gold-gradient">
            Privacy Policy
          </h1>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Last updated: 27 December 2026
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">1. Account &amp; Authentication</h2>
          <p>
            Punya Yatra uses <strong className="text-white">Clerk</strong> (supporting Google Sign-In) for authentication. Browsing circuits, search, heritage notes, and local Yatra planning work without an account. Signing in is only required to save progress across devices, record check-ins, write reflections, or share achievement cards.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">2. Information Stored</h2>
          <p>
            When signed in, visited shrine IDs, visit dates, optional short reflections (≤140 chars), badge display name, selected deity theme, and leaderboard opt-out preference are stored in <strong className="text-white">Clerk private user metadata</strong> scoped to your account (not separately end-to-end encrypted with a user-held key). Saved Yatra Planner itineraries and guest UI preferences are stored locally in your browser&apos;s <code className="text-white">localStorage</code>. Shareable itinerary URLs (<code className="text-white">?plan=</code>) encode stop IDs and plan metadata directly inside the link.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">3. Location &amp; GPS Verification Limitations</h2>
          <p>
            City/address search queries are proxied through <strong className="text-white">OpenStreetMap Nominatim</strong> solely to resolve coordinates. Nearby distance sorting runs inside your browser. When you initiate a live shrine check-in, your device-reported coordinates and reported accuracy are sent over HTTPS solely to validate distance against the shrine&apos;s geofence on our server—raw coordinates are <strong className="text-white">immediately discarded and never logged or stored</strong>. Only the server timestamp and Gold/Silver status are saved. Browser GPS reflects device-reported proximity at check-in time; it is <strong className="text-white">not</strong> proof of temple entry and cannot guarantee resistance against modified devices.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">4. Public Leaderboard &amp; Shared Cards</h2>
          <p>
            The active pilgrim leaderboard (currently querying up to 100 accounts) displays only display name, avatar image URL, selected theme, Gold check-in count, and Gold seal count. Emails, Clerk user IDs, raw coordinates, and private reflection notes are <strong className="text-white">never</strong> exposed. You may opt out at any time using the <strong className="text-white">Visible / Hidden on Leaderboard</strong> toggle inside the My Badges dashboard. Dynamic share links (<code className="text-white">/share/…</code>) show only the name, count, theme, and seal tier contained in the link you choose to share.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">5. Third-Party Services &amp; Analytics</h2>
          <p>
            Punya Yatra relies on <strong className="text-white">Vercel</strong> (hosting &amp; cookie-free aggregate Web Analytics), <strong className="text-white">Clerk</strong> (authentication &amp; private metadata), <strong className="text-white">OpenStreetMap Nominatim</strong> (geocoding), and external <strong className="text-white">Google Maps</strong> links. When configured, <strong className="text-white">Upstash Redis</strong> processes hashed rate-limit keys temporarily with short expiry TTLs. We do not sell personal data or run advertising trackers.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">6. Community Correction Drafts</h2>
          <p>
            The <strong className="text-white">Suggest Correction</strong> tool currently generates a local JSON draft file on your device for manual editorial review. It does not upload personal data to our server or directly alter canonical shrine records.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">7. Export, Retention &amp; Deletion</h2>
          <p>
            Signed-in users can download a portable JSON copy of their pilgrimage record anytime from the My Badges dashboard. Raw check-in coordinates have zero retention. Saved visits and reflections remain until removed by you or upon account deletion through your Clerk account controls or administrator request. Note that self-service in-app account deletion is not yet automated inside Punya Yatra.
          </p>
        </section>
      </div>
    </div>
  );
}
