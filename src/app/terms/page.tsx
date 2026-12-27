import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use · Punya Yatra",
  description: "Terms of use for Punya Yatra sacred pilgrimage tracker.",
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
            Last updated: December 2026
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">1. Purpose</h2>
          <p>
            Punya Yatra is a free, devotional pilgrimage tracker designed to help visitors explore sacred Hindu circuits across Bharat and beyond, track personal visits, and generate commemorative badges.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">2. Location & Tradition Accuracy</h2>
          <p>
            Several traditional lists (such as the 51 Shakti Peethas, Pancha Dwarka, and Sapta Badri) vary across regional Hindu traditions. Coordinates and Google Maps links are provided for convenience—always verify temple timings, routes, weather, and local access advisories before traveling.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">3. Respectful Use</h2>
          <p>
            Do not abuse the geocoding endpoint, attempt unauthorized access to other accounts, or submit unlawful content in reflection notes. We reserve the right to restrict abusive traffic to preserve service availability for all pilgrims.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
          <h2 className="text-base font-bold text-white">4. Service Availability</h2>
          <p>
            Punya Yatra is provided &ldquo;as is&rdquo; without warranties of uninterrupted availability. External links open third-party services such as Google Maps, which have their own terms and privacy policies.
          </p>
        </section>
      </div>
    </div>
  );
}
