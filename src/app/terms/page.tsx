import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use · Punya Yatra",
  description: "Terms of use and content disclaimers for Punya Yatra.",
};

export default function TermsPage() {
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
            उपयोग की शर्तें
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-gold-gradient">
            Terms of Use
          </h1>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Last updated: 27 December 2026
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">1. Purpose &amp; Ownership</h2>
          <p>
            Punya Yatra is a devotional pilgrimage discovery, heritage, and trip-planning platform. The application, curation, original UI, and bespoke assets are proprietary (All Rights Reserved).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">2. Traditions, Coordinates &amp; Planning Distances</h2>
          <p>
            Traditional pilgrimage lists (such as Shakti Peethas, Paadal Petra Sthalams, Divya Desams, Pancha Dwarka, and Chausath Yogini) vary across regional and textual traditions. Yatra Planner displays <strong className="text-white">straight-line geographic distances (Haversine)</strong> — never actual road distances or driving times. Always confirm temple timings, seasonal closures, visas, weather, and local access advisories independently before traveling.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">3. Check-Ins, Seals &amp; Leaderboard</h2>
          <p>
            Gold seals reflect server-validated proximity checks based on device-reported browser GPS (not proof of temple entry or darshan). Silver entries reflect self-reported past visits. Abuse of check-in endpoints, rate-limit evasion, or unlawful notes are prohibited and may be restricted to protect service reliability.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">4. Community Correction Drafts</h2>
          <p>
            Suggested corrections generated via the platform remain drafts awaiting editorial review and do not automatically modify canonical pilgrimage records.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">5. Service Availability &amp; External Links</h2>
          <p>
            Punya Yatra is provided &ldquo;as is&rdquo; without warranties of uninterrupted uptime. External links (such as Google Maps and heritage references) are governed by their respective operators&apos; terms and privacy policies.
          </p>
        </section>
      </div>
    </div>
  );
}
