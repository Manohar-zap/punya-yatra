import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="temple-card max-w-md w-full rounded-3xl p-8 text-center">
        <p className="font-sanskrit text-sm mb-2" style={{ color: "var(--accent-2)" }}>
          मार्ग नहीं मिला
        </p>
        <h1 className="font-display text-5xl text-gold-gradient mb-2">404</h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          This sacred path doesn&apos;t exist. Return home to continue your pilgrimage.
        </p>
        <Link
          href="/"
          className="theme-btn inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold hover:brightness-110 transition"
        >
          Return to Punya Yatra
        </Link>
      </div>
    </div>
  );
}
