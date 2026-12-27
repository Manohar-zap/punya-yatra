import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy · Punya Yatra",
  description: "How Punya Yatra protects your pilgrimage data, account, and location privacy.",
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
            Last updated: December 2026
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">1. Account & Authentication</h2>
          <p>
            Punya Yatra uses <strong className="text-white">Clerk</strong> for secure authentication. Signing in is only required if you choose to save progress, write reflections, or earn shareable achievement badges. Guest browsing requires no account.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">2. Pilgrimage Progress & Cloud Sync</h2>
          <p>
            When signed in, your visited shrines, dates, brief reflections, badge display name, and selected deity theme are stored securely in encrypted server-side account metadata scoped strictly to your unique user ID. No other user can read or modify your progress.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">3. Location & GPS Data</h2>
          <p>
            Location search queries are proxied through OpenStreetMap Nominatim strictly to resolve coordinates. For nearby distance sorting, calculations run inside your browser. When you confirm a live shrine check-in, your device-reported coordinates and accuracy are sent over HTTPS solely to validate distance against the temple&apos;s geofence on our server—raw coordinates are <strong className="text-white">immediately discarded and never logged or stored</strong>. Only the check-in timestamp and verification status are retained. Note that browser GPS reflects device-reported location at check-in time and is not cryptographic proof of physical presence.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">4. Analytics & Cookies</h2>
          <p>
            We use privacy-friendly, cookie-free <strong className="text-white">Vercel Web Analytics</strong> to understand aggregate page visits. We do not run advertising trackers or sell personal data.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">5. Your Control & Deletion</h2>
          <p>
            You may uncheck any shrine, clear reflections, or sign out at any time. To permanently delete your account and all associated cloud metadata, use the account management controls in Clerk or contact the site administrator.
          </p>
        </section>
      </div>
    </div>
  );
}
