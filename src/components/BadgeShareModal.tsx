"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Link2,
  Share2,
  Sparkles,
  X,
  Lock,
} from "lucide-react";
import type { PilgrimageGroup } from "@/types/pilgrimage";
import {
  renderBadgeCanvas,
  type BadgeFormat,
  type BadgeTier,
} from "@/components/BadgeCanvas";
import type { ThemeId } from "@/lib/themes";

interface BadgeShareModalProps {
  group: PilgrimageGroup;
  pilgrimName: string;
  onPilgrimNameChange: (name: string) => void;
  completedCount: number;
  verifiedCount?: number;
  totalCount: number;
  completedDate?: string;
  silverCompletedDate?: string;
  themeId: ThemeId;
  isSignedIn: boolean;
  onRequireAuth: () => void;
  onClose: () => void;
}

export function BadgeShareModal({
  group,
  pilgrimName,
  onPilgrimNameChange,
  completedCount,
  verifiedCount = completedCount,
  totalCount,
  completedDate,
  silverCompletedDate,
  themeId,
  isSignedIn,
  onRequireAuth,
  onClose,
}: BadgeShareModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [format, setFormat] = useState<BadgeFormat>("story");
  const unverifiedCount = Math.max(0, completedCount - verifiedCount);
  const isSemiVerified = verifiedCount >= 1 && unverifiedCount >= 1;
  const [tier, setTier] = useState<BadgeTier>(() =>
    verifiedCount >= 1 ? "gold" : completedCount >= 1 ? "silver" : "gold"
  );
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const effectiveTier: BadgeTier =
    verifiedCount === 0 && unverifiedCount > 0 ? "silver" : tier;
  const isSilver = effectiveTier === "silver";
  const displayCount = isSilver ? completedCount : verifiedCount;
  const activeCompletedDate = isSilver
    ? silverCompletedDate ?? completedDate
    : completedDate;
  const isUnlocked = displayCount >= totalCount && totalCount > 0;
  const canShare = isSignedIn && displayCount >= 1;

  const shareQuery = new URLSearchParams({
    done: String(displayCount),
    name: (pilgrimName || "").trim().slice(0, 32) || "Devoted Yatri",
    theme: themeId,
    tier: effectiveTier,
  }).toString();
  const shareUrl = `https://punya-yatra-alpha.vercel.app/share/${group.id}?${shareQuery}`;

  const tierWord = isSilver ? "Silver (self-logged)" : "Gold (GPS-verified)";
  const caption = isUnlocked
    ? isSilver
      ? `🙏 Honoring my ${group.title} (${group.sanskritTitle}) journey — ${displayCount}/${totalCount} sacred sites logged (${tierWord}) on Punya Yatra ✨\n\n${shareUrl}\n\n#PunyaYatra #${group.title.replace(/[^a-zA-Z0-9]/g, "")} #HinduPilgrimage #BharatDarshan #SanatanaDharma #SacredIndia`
      : `🙏 Blessed to complete the ${group.title} (${group.sanskritTitle}) pilgrimage — ${displayCount}/${totalCount} GPS-verified sacred sites! Earned the Gold "${group.badgeTitle}" (${group.badgeSanskrit}) badge on Punya Yatra ✨\n\n${shareUrl}\n\n#PunyaYatra #${group.title.replace(/[^a-zA-Z0-9]/g, "")} #HinduPilgrimage #BharatDarshan #SanatanaDharma #SacredIndia`
    : displayCount >= 1
    ? `🙏 On my sacred ${group.title} (${group.sanskritTitle}) journey — ${displayCount}/${totalCount} ${
        isSilver ? "logged visit" : "GPS-verified shrine"
      }${displayCount === 1 ? "" : "s"} (${tierWord}) on Punya Yatra! Next goal: "${group.badgeTitle}" ✨\n\n${shareUrl}\n\n#PunyaYatra #${group.title.replace(/[^a-zA-Z0-9]/g, "")} #BharatDarshan #PilgrimageJourney`
    : `🙏 Planning my ${group.title} (${group.sanskritTitle}) pilgrimage on Punya Yatra! Goal: "${group.badgeTitle}" (${totalCount} sacred sites) ✨\n\n${shareUrl}\n\n#PunyaYatra #BharatDarshan #PilgrimageJourney`;

  useEffect(() => {
    if (!canvasRef.current) return;
    renderBadgeCanvas(canvasRef.current, {
      group,
      pilgrimName,
      completedCount,
      verifiedCount,
      totalCount,
      completedDate: activeCompletedDate,
      format,
      tier: effectiveTier,
      themeId,
    });
  }, [
    group,
    pilgrimName,
    completedCount,
    verifiedCount,
    totalCount,
    activeCompletedDate,
    format,
    effectiveTier,
    themeId,
  ]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `punya-yatra-${group.id}-${effectiveTier}-${format}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    setShareNote("High-resolution PNG saved! Upload directly to Instagram Stories or Posts.");
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSharing(true);
    setShareNote(null);

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) throw new Error("Unable to render image");

      const file = new File(
        [blob],
        `punya-yatra-${group.id}-${effectiveTier}-${format}.png`,
        {
          type: "image/png",
        }
      );

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${group.badgeTitle} — Punya Yatra`,
          text: caption,
          url: shareUrl,
          files: [file],
        });
        setShareNote("Shared successfully!");
      } else if (navigator.share) {
        await navigator.share({
          title: `${group.badgeTitle} — Punya Yatra`,
          text: caption,
          url: shareUrl,
        });
        handleDownload();
      } else {
        handleDownload();
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setShareNote("Direct sharing isn't supported here — downloaded PNG instead.");
        handleDownload();
      }
    } finally {
      setSharing(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setShareNote("Clickable preview link copied! Paste into WhatsApp, Discord, X, or an Instagram Story Link sticker.");
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setShareNote("Could not copy link automatically.");
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareNote("Could not copy automatically — please select and copy the caption below.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 overflow-y-auto overscroll-contain"
      onClick={onClose}
    >
      <div
        className="temple-card relative w-full max-w-4xl rounded-t-3xl sm:rounded-3xl p-4 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] my-auto max-h-[94dvh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close badge modal"
          className="absolute right-4 top-4 z-30 rounded-full bg-black/45 border border-white/15 p-2 text-white/85 hover:text-white hover:bg-white/20 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5 pr-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={group.image}
            alt={group.title}
            className="w-12 h-12 rounded-2xl object-cover border border-[#D4AF37]/50 shrink-0"
          />
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-gold-gradient leading-tight flex items-center gap-2">
              {isUnlocked ? (
                <>
                  <Sparkles className={`w-5 h-5 ${isSilver ? "text-slate-200" : "text-[#F6D776]"}`} />
                  {group.badgeTitle} ({isSilver ? "Silver" : "Gold"})
                </>
              ) : canShare ? (
                <>
                  <Sparkles className={`w-5 h-5 ${isSilver ? "text-slate-200" : "text-[#F6D776]"}`} />
                  {group.badgeTitle} ({isSilver ? "Silver" : "Gold"} Milestone)
                </>
              ) : (
                <>
                  <Lock className="w-5 h-5 text-[#D7C2A3]" />
                  {group.badgeTitle} (Preview)
                </>
              )}
            </h2>
            <p className="text-xs sm:text-sm text-[#D7C2A3]">
              {isUnlocked
                ? isSilver
                  ? "Silver card unlocked! Counts all visits including self-logged dates."
                  : "Gold card unlocked! 100% live GPS-verified sacred seal."
                : canShare
                ? isSilver
                  ? `Silver milestone share unlocked (${displayCount}/${totalCount} logged${
                      isSemiVerified ? ` • ${verifiedCount} GPS + ${unverifiedCount} self-logged` : ""
                    }).`
                  : `Gold milestone share unlocked (${displayCount}/${totalCount} GPS-verified)!`
                : `Verify live GPS or log a past visit in ${group.title} to share your card.`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {/* Canvas preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl bg-black/40 border border-[#D4AF37]/20 p-4">
            <canvas
              ref={canvasRef}
              className={`rounded-xl shadow-2xl border border-[#D4AF37]/30 ${
                format === "story"
                  ? "w-auto max-w-[240px] sm:max-w-[300px] max-h-[40dvh] sm:max-h-none aspect-[9/16]"
                  : "w-full max-w-[280px] sm:max-w-[400px] aspect-square"
              }`}
            />
          </div>

          {/* Controls */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-widest text-[#F6D776] mb-2">
                Card Tier
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTier("gold")}
                  disabled={verifiedCount === 0 && completedCount > 0}
                  className={`rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    effectiveTier === "gold"
                      ? "bg-[#D4AF37]/25 border-[#F6D776] text-[#FFF3C4]"
                      : "bg-white/5 border-white/10 text-[#D7C2A3] hover:bg-white/10"
                  }`}
                >
                  ✦ Gold ({verifiedCount}/{totalCount})
                </button>
                <button
                  type="button"
                  onClick={() => setTier("silver")}
                  className={`rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                    effectiveTier === "silver"
                      ? "bg-slate-300/20 border-slate-200 text-slate-100"
                      : "bg-white/5 border-white/10 text-[#D7C2A3] hover:bg-white/10"
                  }`}
                >
                  ◇ Silver ({completedCount}/{totalCount})
                </button>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#D7C2A3]/85">
                {isSemiVerified
                  ? `Mixed visits detected: Gold counts only your ${verifiedCount} GPS check-in${
                      verifiedCount === 1 ? "" : "s"
                    } (locked dates). Silver counts all ${completedCount} visits (editable dates on self-logged ones).`
                  : verifiedCount === 0 && unverifiedCount > 0
                  ? "No live GPS check-ins yet — Silver card is active for your self-logged visits. Verify live GPS at any temple to unlock Gold."
                  : effectiveTier === "gold"
                  ? "Gold counts live GPS-verified check-ins only and ranks on the global leaderboard."
                  : "Silver includes self-logged past/family visits whose dates you can edit."}
              </p>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-[#F6D776] mb-2">
                Share Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setFormat("story")}
                  className={`rounded-xl px-3 py-2.5 text-sm font-semibold border transition ${
                    format === "story"
                      ? "bg-[#FF9933]/20 border-[#F6D776] text-[#FDF4DF]"
                      : "bg-white/5 border-white/10 text-[#D7C2A3] hover:bg-white/10"
                  }`}
                >
                  IG Story (9:16)
                </button>
                <button
                  onClick={() => setFormat("square")}
                  className={`rounded-xl px-3 py-2.5 text-sm font-semibold border transition ${
                    format === "square"
                      ? "bg-[#FF9933]/20 border-[#F6D776] text-[#FDF4DF]"
                      : "bg-white/5 border-white/10 text-[#D7C2A3] hover:bg-white/10"
                  }`}
                >
                  IG Post (1:1)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-[#F6D776] mb-2">
                Name on Badge
              </label>
              <input
                type="text"
                value={pilgrimName}
                onChange={(e) => onPilgrimNameChange(e.target.value)}
                disabled={!isSignedIn}
                placeholder={isSignedIn ? "Enter your name" : "Sign in to customize"}
                maxLength={32}
                className="w-full rounded-xl bg-black/40 border border-[#D4AF37]/35 px-3.5 py-2.5 text-base sm:text-sm text-[#FDF4DF] placeholder:text-[#D7C2A3]/50 focus:outline-none focus:border-[#F6D776] disabled:opacity-60"
              />
            </div>

            {!isSignedIn ? (
              <div className="space-y-2.5 pt-1">
                <button
                  onClick={onRequireAuth}
                  className="theme-btn w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-lg hover:brightness-110 transition cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  Sign in with Google to Earn & Share
                </button>
                <p className="text-[11px] text-center opacity-80" style={{ color: "var(--text-muted)" }}>
                  Guest mode can preview badges only. Progress requires Google Sign-In.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <button
                  onClick={handleNativeShare}
                  disabled={sharing || !canShare}
                  className="theme-btn w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-lg hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  {sharing
                    ? "Preparing Share…"
                    : isUnlocked
                    ? `Share ${isSilver ? "Silver" : "Gold"} Badge to Instagram`
                    : canShare
                    ? `Share ${isSilver ? "Silver" : "Gold"} Journey Card`
                    : "Verify or Log 1 Site to Share"}
                </button>

                <button
                  onClick={handleDownload}
                  disabled={!canShare}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 disabled:opacity-50 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download High-Res PNG
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/5 border border-white/20 px-4 py-2.5 text-xs font-semibold text-[#F6D776] hover:bg-white/15 transition cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied Clickable Share Link!
                    </>
                  ) : (
                    <>
                      <Link2 className="w-4 h-4" />
                      Copy Link (X / Discord / IG Sticker)
                    </>
                  )}
                </button>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs uppercase tracking-widest text-[#F6D776]">
                  Caption & Hashtags
                </label>
                <button
                  onClick={handleCopyCaption}
                  className="text-xs flex items-center gap-1 text-[#FF9933] hover:text-[#F6D776] font-medium cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
              <textarea
                readOnly
                value={caption}
                rows={4}
                className="w-full rounded-xl bg-black/40 border border-[#D4AF37]/25 px-3 py-2 text-xs text-[#D7C2A3] leading-relaxed resize-none focus:outline-none"
              />
            </div>

            {shareNote && (
              <p className="text-xs rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-3 py-2 text-[#F6D776]">
                {shareNote}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
