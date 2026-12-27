import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Award, MapPin, Sparkles } from "lucide-react";
import { PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import { SHARED_MAPS_LIST_URLS } from "@/data/sharedMapsLists";
import { getTheme, type ThemeId } from "@/lib/themes";
import { BrandLogo } from "@/components/BrandLogo";

const SITE_URL = "https://punya-yatra-alpha.vercel.app";

const VALID_THEMES = new Set<ThemeId>([
  "all",
  "shiva",
  "vishnu",
  "brahma",
  "shakti",
  "ganesha",
  "murugan",
  "ayyappa",
  "rivers",
  "navagraha",
]);

type BadgeTier = "gold" | "silver" | "mixed";

function sanitizeName(raw: string | undefined): string {
  if (!raw) return "Devoted Yatri";
  const cleaned = raw.replace(/[\x00-\x1F\x7F<>]/g, "").trim().slice(0, 32);
  return cleaned || "Devoted Yatri";
}

function parseParams(
  groupSitesCount: number,
  sp: { done?: string; name?: string; theme?: string; tier?: string }
) {
  const parsedDone = Number.parseInt(sp.done ?? "0", 10);
  const done = Number.isFinite(parsedDone)
    ? Math.max(0, Math.min(groupSitesCount, parsedDone))
    : 0;
  const name = sanitizeName(sp.name);
  const rawTheme = (sp.theme ?? "all") as ThemeId;
  const themeId: ThemeId = VALID_THEMES.has(rawTheme) ? rawTheme : "all";
  const tier: BadgeTier =
    sp.tier === "silver" ? "silver" : sp.tier === "mixed" ? "mixed" : "gold";
  return { done, name, themeId, tier };
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ done?: string; name?: string; theme?: string; tier?: string }>;
}): Promise<Metadata> {
  const { groupId } = await params;
  const sp = await searchParams;
  const group = PILGRIMAGE_GROUPS.find((g) => g.id === groupId);
  if (!group) return { title: "Punya Yatra" };

  const total = group.sites.length;
  const { done, name, themeId, tier } = parseParams(total, sp);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const isUnlocked = done >= total && total > 0;
  const tierLabel =
    tier === "mixed" ? "Gold–Silver" : tier === "silver" ? "Silver" : "Gold";

  const title = isUnlocked
    ? `${name} earned the ${tierLabel} "${group.badgeTitle}" seal — Punya Yatra`
    : done >= 1
    ? `${name}: ${done}/${total} in ${group.title} (${pct}%) — Punya Yatra`
    : `${group.title} (${total} Sacred Sites) — Punya Yatra`;

  const description = isUnlocked
    ? `Completed all ${total} sacred sites of ${group.title} (${group.sanskritTitle}) on Punya Yatra! Tap to begin your own pilgrimage.`
    : done >= 1
    ? `${done} of ${total} sacred sites visited on the ${group.title} pilgrimage. Tap to track your own yatra & earn shareable badges.`
    : group.description;

  const ogQuery = new URLSearchParams({
    done: String(done),
    name,
    theme: themeId,
    tier,
  }).toString();

  const ogImageUrl = `${SITE_URL}/api/og/${encodeURIComponent(group.id)}?${ogQuery}`;
  const canonicalUrl = `${SITE_URL}/share/${encodeURIComponent(group.id)}?${ogQuery}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      siteName: "Punya Yatra",
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${tierLabel} ${group.badgeTitle} — ${group.title}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ShareBadgePage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ done?: string; name?: string; theme?: string; tier?: string }>;
}) {
  const { groupId } = await params;
  const sp = await searchParams;
  const group = PILGRIMAGE_GROUPS.find((g) => g.id === groupId);
  if (!group) notFound();

  const total = group.sites.length;
  const { done, name, themeId, tier } = parseParams(total, sp);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const isUnlocked = done >= total && total > 0;
  const isSilver = tier === "silver";
  const isMixed = tier === "mixed";
  const theme = getTheme(themeId);
  const mapsListUrl = SHARED_MAPS_LIST_URLS[group.id] ?? null;

  return (
    <main
      data-theme={themeId}
      className="min-h-[100dvh] flex items-center justify-center p-4 sm:p-6"
      style={{
        background: `radial-gradient(ellipse 85% 55% at 50% -10%, ${theme.glow}, transparent 65%), linear-gradient(180deg, ${theme.canvasBgTop} 0%, ${theme.canvasBgMid} 50%, ${theme.canvasBgBot} 100%)`,
      }}
    >
      <div
        className={`temple-card w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl ${
          isMixed ? "border-2 border-[#D4AF37]" : isSilver ? "border border-slate-300/60" : ""
        }`}
      >
        {/* Full-bleed 16:9 Kangra painting */}
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={group.image}
            alt={group.title}
            className="w-full h-full object-cover object-top"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(6,8,14,0.92) 0%, rgba(6,8,14,0.28) 55%, transparent 100%)",
            }}
          />
          <div className="absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-3 py-1">
            <BrandLogo className="w-5 h-5" />
            <span className="text-[11px] font-bold tracking-wider uppercase text-white">
              Punya Yatra
            </span>
          </div>
          <div className="absolute bottom-3.5 left-4 right-4">
            <p
              className="font-sanskrit text-xs sm:text-sm drop-shadow"
              style={{ color: theme.primary }}
            >
              {group.badgeSanskrit}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl text-white leading-tight drop-shadow-md">
              {group.badgeTitle}
            </h1>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 space-y-5 text-center">
          <div className="space-y-1.5">
            <div
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
              style={{
                borderColor: isMixed
                  ? "rgba(212,175,55,0.9)"
                  : isSilver
                  ? "rgba(226,232,240,0.7)"
                  : `${theme.canvasFrame}88`,
                color: isSilver || isMixed ? "#F1F5F9" : theme.primary,
                background: isSilver || isMixed ? "rgba(148,163,184,0.18)" : "rgba(0,0,0,0.35)",
              }}
            >
              {isUnlocked ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  {isMixed
                    ? "✦ Gold • Silver Seal"
                    : isSilver
                    ? "◇ Silver Seal"
                    : "✦ Gold Seal"}
                </>
              ) : done >= 1 ? (
                <>
                  <Award className="w-3.5 h-3.5" />
                  {isMixed
                    ? "✦ Gold • Silver Milestone"
                    : isSilver
                    ? "◇ Silver Milestone"
                    : "✦ Gold Milestone"}
                </>
              ) : (
                <>
                  <Award className="w-3.5 h-3.5" />
                  Sacred Pilgrimage Circuit
                </>
              )}
            </div>

            <h2 className="font-display text-xl sm:text-2xl text-white pt-1">
              {done >= 1 ? name : group.title}
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
              {done >= 1
                ? `${done} of ${total} sacred sites visited in ${group.title} (${pct}%)`
                : group.description}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="max-w-sm mx-auto">
            <div className="h-2.5 rounded-full bg-black/55 overflow-hidden border border-white/15">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(done >= 1 ? 5 : 0, pct)}%`,
                  background: isSilver || isMixed
                    ? "linear-gradient(90deg, #94A3B8, #F1F5F9)"
                    : `linear-gradient(90deg, ${theme.secondary}, ${theme.primary})`,
                }}
              />
            </div>
          </div>

          <p
            className="font-sanskrit text-xs sm:text-sm opacity-90"
            style={{ color: theme.primary }}
          >
            {theme.mantra}
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Link
              href="/"
              className="theme-btn flex-1 inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold hover:brightness-110 transition shadow-lg"
            >
              Start Your Own Yatra
              <ArrowRight className="w-4 h-4" />
            </Link>
            {mapsListUrl && (
              <a
                href={mapsListUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 px-4 py-3 text-sm font-semibold text-white transition"
              >
                <MapPin className="w-4 h-4" style={{ color: theme.primary }} />
                Save List
              </a>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
