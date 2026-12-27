"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep error handling quiet in production without leaking stack traces to users
    void error;
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="temple-card max-w-md w-full rounded-3xl p-8 text-center">
        <div className="flex justify-center mb-3">
          <BrandLogo className="w-14 h-14" />
        </div>
        <h1 className="font-display text-3xl text-gold-gradient mb-2">
          Something went wrong
        </h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          An unexpected interruption occurred. Your saved cloud progress is safe.
        </p>
        <button
          onClick={reset}
          className="theme-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold hover:brightness-110 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    </div>
  );
}
