"use client";

import { useMemo, useState } from "react";
import { Download, Eye, EyeOff, FileWarning, Globe2, MapPin } from "lucide-react";
import { ALL_CATALOG_SITES, CANONICAL_UNIQUE_PLACE_COUNT, countUniqueCanonicalVisited } from "@/lib/catalog";
import type { VisitRecord } from "@/types/pilgrimage";

interface ProgressDashboardProps {
  visits: Record<string, VisitRecord>;
  isSignedIn: boolean;
  hideFromLeaderboard: boolean;
  onToggleLeaderboardVisibility: (hide: boolean) => void;
  pilgrimName: string;
  onNotify: (msg: string) => void;
}

export function ProgressDashboard({
  visits,
  isSignedIn,
  hideFromLeaderboard,
  onToggleLeaderboardVisibility,
  pilgrimName,
  onNotify,
}: ProgressDashboardProps) {
  const [showCorrectionForm, setShowCorrectionForm] = useState(false);
  const [corrSite, setCorrSite] = useState("");
  const [corrIssue, setCorrIssue] = useState("");
  const [corrSource, setCorrSource] = useState("");

  const stats = useMemo(() => {
    const visitedIds = Object.keys(visits);
    const goldIds = visitedIds.filter((id) => visits[id]?.verifiedByGps === true);
    const silverIds = visitedIds.filter((id) => visits[id]?.verifiedByGps !== true);

    const uniqueAll = countUniqueCanonicalVisited(visitedIds).totalUnique;
    const uniqueGold = countUniqueCanonicalVisited(goldIds).totalUnique;
    const uniqueSilver = countUniqueCanonicalVisited(silverIds).totalUnique;

    const visitedSet = new Set(visitedIds);
    const byDeity = new Map<string, number>();
    const countries = new Set<string>();
    const states = new Set<string>();
    const seenCanonical = new Set<string>();

    for (const s of ALL_CATALOG_SITES) {
      if (!visitedSet.has(s.id)) continue;
      if (seenCanonical.has(s.canonicalPlaceId)) continue;
      seenCanonical.add(s.canonicalPlaceId);
      byDeity.set(s.deityCategory, (byDeity.get(s.deityCategory) ?? 0) + 1);
      countries.add(s.country);
      states.add(s.state);
    }

    return {
      uniqueAll,
      uniqueGold,
      uniqueSilver,
      rawCount: visitedIds.length,
      deities: [...byDeity.entries()].sort((a, b) => b[1] - a[1]),
      countries: [...countries].sort(),
      states: [...states].sort(),
    };
  }, [visits]);

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "Punya Yatra",
      pilgrimName: pilgrimName || "Devoted Yatri",
      uniquePlacesVisited: stats.uniqueAll,
      visits,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `punya-yatra-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported your pilgrimage history as JSON.");
  };

  const handleDownloadCorrection = () => {
    if (!corrSite.trim() || !corrIssue.trim()) {
      onNotify("Enter the shrine name and issue description first.");
      return;
    }
    const report = {
      status: "pending_editorial_review",
      submittedAt: new Date().toISOString(),
      siteOrCircuit: corrSite.trim(),
      issueDescription: corrIssue.trim(),
      sourceUrlOrReference: corrSource.trim() || "not provided",
      note: "Community correction draft — canonical data is never modified automatically.",
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `punya-yatra-correction-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setCorrSite("");
    setCorrIssue("");
    setCorrSource("");
    setShowCorrectionForm(false);
    onNotify("Correction report saved (Pending Editorial Review).");
  };

  return (
    <div className="temple-card rounded-3xl p-4 sm:p-6 mb-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest font-bold" style={{ color: "var(--accent-2)" }}>
            Personal Progress Summary · Deduplicated
          </p>
          <h3 className="font-display text-xl sm:text-2xl text-white">
            Canonical Pilgrimage Record
          </h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Shared shrines (like Kedarnath, Badrinath &amp; Rameswaram) count <strong>once</strong> across {CANONICAL_UNIQUE_PLACE_COUNT} unique canonical places.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSignedIn && (
            <>
              <button
                type="button"
                onClick={() => onToggleLeaderboardVisibility(!hideFromLeaderboard)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
              >
                {hideFromLeaderboard ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {hideFromLeaderboard ? "Hidden on Leaderboard" : "Visible on Leaderboard"}
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowCorrectionForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 px-3 py-1.5 text-xs font-semibold text-amber-200 transition cursor-pointer"
          >
            <FileWarning className="w-3.5 h-3.5" />
            Suggest Correction
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
        <div className="rounded-2xl bg-black/35 border border-white/10 p-3">
          <p className="font-display text-xl text-white leading-none">{stats.uniqueAll}</p>
          <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--text-muted)" }}>
            Unique Places
          </p>
        </div>
        <div className="rounded-2xl bg-black/35 border border-amber-300/30 p-3">
          <p className="font-display text-xl text-amber-300 leading-none">{stats.uniqueGold}</p>
          <p className="text-[10px] uppercase tracking-wider mt-1 text-amber-200/80">
            Location Verified
          </p>
        </div>
        <div className="rounded-2xl bg-black/35 border border-slate-300/30 p-3">
          <p className="font-display text-xl text-slate-200 leading-none">{stats.uniqueSilver}</p>
          <p className="text-[10px] uppercase tracking-wider mt-1 text-slate-300/80">
            Self-Logged Past
          </p>
        </div>
        <div className="rounded-2xl bg-black/35 border border-white/10 p-3">
          <p className="font-display text-xl text-emerald-300 leading-none">
            {stats.states.length} / {stats.countries.length}
          </p>
          <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--text-muted)" }}>
            States / Countries
          </p>
        </div>
      </div>

      {(stats.deities.length > 0 || stats.countries.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {stats.deities.map(([cat, count]) => (
            <span
              key={cat}
              className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-white capitalize"
            >
              {cat}: <strong>{count}</strong>
            </span>
          ))}
          {stats.countries.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-emerald-200">
              <Globe2 className="w-3 h-3" /> {stats.countries.join(", ")}
            </span>
          )}
          {stats.states.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/15 px-2.5 py-0.5 text-white/80">
              <MapPin className="w-3 h-3" /> {stats.states.slice(0, 6).join(", ")}
              {stats.states.length > 6 ? ` +${stats.states.length - 6}` : ""}
            </span>
          )}
        </div>
      )}

      {showCorrectionForm && (
        <div className="rounded-2xl bg-black/45 border border-amber-400/35 p-4 space-y-2.5">
          <p className="text-xs font-bold text-amber-200">
            Community Data Correction Draft (Pending Editorial Review)
          </p>
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Submissions never overwrite canonical pilgrimage records automatically. Download your structured evidence JSON for reviewer inspection.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={corrSite}
              onChange={(e) => setCorrSite(e.target.value)}
              placeholder="Shrine name / site ID (e.g. ppx-16)"
              className="rounded-xl bg-black/50 border border-white/20 px-3 py-2 text-base sm:text-xs text-white focus:outline-none"
            />
            <input
              type="text"
              value={corrSource}
              onChange={(e) => setCorrSource(e.target.value)}
              placeholder="Source URL or reference (optional)"
              className="rounded-xl bg-black/50 border border-white/20 px-3 py-2 text-base sm:text-xs text-white focus:outline-none"
            />
          </div>
          <textarea
            value={corrIssue}
            onChange={(e) => setCorrIssue(e.target.value)}
            rows={2}
            placeholder="Describe the coordinate error, alternate name, or tradition note…"
            className="w-full rounded-xl bg-black/50 border border-white/20 px-3 py-2 text-base sm:text-xs text-white focus:outline-none resize-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownloadCorrection}
              className="theme-btn rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              Download Review Report
            </button>
            <button
              type="button"
              onClick={() => setShowCorrectionForm(false)}
              className="rounded-xl bg-white/10 px-3 py-2 text-xs text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
