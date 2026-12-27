"use client";

import { useState } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { HOME_DEITY_THEMES, type DeityTheme, type ThemeId } from "@/lib/themes";
import { BrandLogo } from "@/components/BrandLogo";

interface DeitySelectorScreenProps {
  currentTheme: ThemeId;
  onSelect: (id: ThemeId) => void;
  onClose?: () => void;
}

export function DeitySelectorScreen({
  currentTheme,
  onSelect,
  onClose,
}: DeitySelectorScreenProps) {
  const [hovered, setHovered] = useState<ThemeId>(currentTheme);
  const preview =
    HOME_DEITY_THEMES.find((t) => t.id === hovered) ?? HOME_DEITY_THEMES[3];

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain"
      data-theme={hovered}
      style={{
        background: `
          radial-gradient(ellipse 85% 55% at 50% -10%, ${preview.glow}, transparent 65%),
          linear-gradient(180deg, var(--bg-top) 0%, var(--bg-mid) 50%, var(--bg-bot) 100%)
        `,
        transition: "background 0.45s ease",
      }}
    >
      <div className="relative min-h-[100dvh] max-w-6xl mx-auto px-3.5 sm:px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close theme selector"
            className="fixed right-3.5 sm:right-5 top-[max(0.875rem,env(safe-area-inset-top))] z-30 rounded-full bg-black/55 border border-white/25 p-2.5 text-white/85 hover:text-white hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        {/* Sacred header */}
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10 px-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 backdrop-blur-md px-3.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold mb-3.5 sm:mb-4 max-w-full"
               style={{ color: preview.primary }}>
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="font-sanskrit truncate">{preview.mantra}</span>
          </div>

          <div className="flex justify-center mb-2.5 sm:mb-3">
            <BrandLogo className="w-14 h-14 sm:w-20 sm:h-20 animate-soft-glow" />
          </div>

          <h1 className="font-display text-3xl sm:text-5xl text-gold-gradient leading-tight">
            Choose Your Sacred Path
          </h1>
          <p className="text-xs sm:text-base mt-2" style={{ color: "var(--text-muted)" }}>
            Select your devotion to transform the entire experience — colors, mantras, pilgrimage lists & achievement badges.
          </p>
        </div>

        {/* Iconic Shiva / Vishnu / Devi + All Yatras Single-Column Solo Stack */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 max-w-3xl mx-auto w-full">
          {HOME_DEITY_THEMES.map((theme: DeityTheme) => {
            const isActive = hovered === theme.id;
            return (
              <button
                key={theme.id}
                onMouseEnter={() => setHovered(theme.id)}
                onFocus={() => setHovered(theme.id)}
                onClick={() => onSelect(theme.id)}
                className={`group relative rounded-3xl overflow-hidden text-left border transition-all duration-300 cursor-pointer aspect-[16/9] w-full active:scale-[0.98] ${
                  isActive
                    ? "sm:scale-[1.02] border-white/70 shadow-2xl"
                    : "border-white/15 hover:border-white/55"
                }`}
                style={
                  isActive
                    ? { boxShadow: `0 18px 42px ${theme.glow}` }
                    : undefined
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={theme.cardImage}
                  alt={theme.label}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div
                  className="absolute inset-0 transition-opacity duration-300"
                  style={{
                    background: `linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.55) 55%, ${theme.canvasBgTop}ee 100%)`,
                  }}
                />

                {/* Top accent dot */}
                <div
                  className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-white/60 shadow-lg"
                  style={{ background: theme.primary }}
                />

                <div className="relative z-10 h-full p-5 sm:p-7 flex flex-col justify-end">
                  <p
                    className="font-sanskrit text-sm sm:text-base drop-shadow"
                    style={{ color: theme.primary }}
                  >
                    {theme.sanskrit}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl text-white leading-tight drop-shadow-md break-words">
                    {theme.label}
                  </h2>
                  <div className="mt-1.5 sm:mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white/95 group-hover:translate-x-1 transition-transform">
                    Enter Path <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs mt-8 opacity-75" style={{ color: "var(--text-muted)" }}>
          You can switch your deity theme anytime from the top bar.
        </p>
      </div>
    </div>
  );
}
