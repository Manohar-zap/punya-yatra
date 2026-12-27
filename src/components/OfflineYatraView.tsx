"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  DownloadCloud,
  ExternalLink,
  HardDrive,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { DEITY_FILTERS, MAJOR_GROUPS, PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import {
  buildCircuitOfflinePack,
  buildPlanOfflinePack,
  clearAllOfflinePacks,
  downloadPackAsJson,
  formatBytes,
  getOfflineStorageStats,
  isPackOutdated,
  loadOfflinePacks,
  removeOfflinePack,
  saveOfflinePack,
  type OfflinePack,
} from "@/lib/offlineYatra";
import { loadSavedPlans, type SavedYatraPlan } from "@/lib/yatraPlanner";
import type { DeityCategory } from "@/types/pilgrimage";

interface OfflineYatraViewProps {
  onOpenGroup: (groupId: string) => void;
  onNotify?: (msg: string) => void;
}

export function OfflineYatraView({
  onOpenGroup,
  onNotify,
}: OfflineYatraViewProps) {
  const [packs, setPacks] = useState<OfflinePack[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedYatraPlan[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [swReady, setSwReady] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [deityFilter, setDeityFilter] = useState<"all" | DeityCategory>("all");
  const [readingPack, setReadingPack] = useState<OfflinePack | null>(null);

  const refreshLocalState = useCallback(() => {
    setPacks(loadOfflinePacks());
    setSavedPlans(loadSavedPlans());
  }, []);

  useEffect(() => {
    refreshLocalState();
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistration("/sw.js")
        .then((reg) => setSwReady(Boolean(reg)))
        .catch(() => setSwReady(false));
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refreshLocalState]);

  const savedPackIds = useMemo(() => new Set(packs.map((p) => p.packId)), [packs]);
  const stats = useMemo(() => getOfflineStorageStats(packs), [packs]);

  const availableCircuits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PILGRIMAGE_GROUPS.filter((g) => {
      if (deityFilter !== "all" && !g.deities.includes(deityFilter)) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.sanskritTitle.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
      );
    });
  }, [query, deityFilter]);

  const handleSaveCircuit = async (groupId: string) => {
    setBusyId(`circuit:${groupId}`);
    try {
      const pack = buildCircuitOfflinePack(groupId);
      if (!pack) return;
      const { ok, packs: next } = await saveOfflinePack(pack);
      setPacks(next);
      onNotify?.(
        ok
          ? `Saved "${pack.title}" (${pack.siteCount} sites) for offline access.`
          : "Storage quota full — remove an old pack and retry."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePlan = async (plan: SavedYatraPlan) => {
    setBusyId(`plan:${plan.id}`);
    try {
      const pack = buildPlanOfflinePack(plan);
      if (!pack) {
        onNotify?.("This itinerary has no valid sites to save offline.");
        return;
      }
      const { ok, packs: next } = await saveOfflinePack(pack);
      setPacks(next);
      onNotify?.(
        ok
          ? `Saved itinerary "${pack.title}" offline.`
          : "Storage quota full — remove an old pack and retry."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveMajorSeven = async () => {
    setBatchBusy(true);
    try {
      let latest = loadOfflinePacks();
      let saved = 0;
      for (const g of MAJOR_GROUPS) {
        const pack = buildCircuitOfflinePack(g.id);
        if (!pack) continue;
        const res = await saveOfflinePack(pack);
        if (res.ok) {
          latest = res.packs;
          saved += 1;
        }
      }
      setPacks(latest);
      onNotify?.(`Downloaded ${saved} major circuits for offline yatra access.`);
    } finally {
      setBatchBusy(false);
    }
  };

  const handleUpdatePack = async (pack: OfflinePack) => {
    if (pack.kind === "circuit") {
      await handleSaveCircuit(pack.refId);
      const refreshed = loadOfflinePacks().find((p) => p.packId === pack.packId);
      if (readingPack?.packId === pack.packId && refreshed) setReadingPack(refreshed);
    } else {
      const plan = savedPlans.find((pl) => pl.id === pack.refId);
      if (plan) {
        await handleSavePlan(plan);
        const refreshed = loadOfflinePacks().find((p) => p.packId === pack.packId);
        if (readingPack?.packId === pack.packId && refreshed) setReadingPack(refreshed);
      } else {
        onNotify?.("Original itinerary was removed from Yatra Planner.");
      }
    }
  };

  const handleRemovePack = async (packId: string) => {
    setBusyId(packId);
    try {
      const next = await removeOfflinePack(packId);
      setPacks(next);
      if (readingPack?.packId === packId) setReadingPack(null);
      onNotify?.("Removed offline pack.");
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    await clearAllOfflinePacks();
    setPacks([]);
    setReadingPack(null);
    onNotify?.("Cleared all offline yatra packs.");
  };

  // Inline Offline Reader — works 100% with zero network connectivity
  if (readingPack) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setReadingPack(null)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Offline Packs
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadPackAsJson(readingPack)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            {readingPack.sharedMapsListUrl && (
              <a
                href={readingPack.sharedMapsListUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="theme-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
              >
                Open Maps List
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        <div className="temple-card rounded-3xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                Cached Offline · v{readingPack.version}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl text-white mt-0.5">
                {readingPack.title}
              </h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {readingPack.subtitle} · Saved{" "}
                {new Date(readingPack.downloadedAt).toLocaleString("en-IN")}
              </p>
            </div>
            <span className="rounded-full bg-black/45 border border-white/15 px-3 py-1 text-xs font-semibold text-white self-start">
              {formatBytes(readingPack.estimatedBytes)}
            </span>
          </div>

          {readingPack.heritage && (
            <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-white inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" style={{ color: "var(--accent-2)" }} />
                Heritage & Essential Context
              </p>
              <p style={{ color: "var(--text-muted)" }}>{readingPack.heritage.origin}</p>
              <p style={{ color: "var(--text-muted)" }}>
                <strong className="text-white/90">Coverage:</strong>{" "}
                {readingPack.heritage.geography}
              </p>
              {readingPack.heritage.recommendedSequence && (
                <p className="text-amber-200/90">
                  <strong>Traditional Sequence:</strong>{" "}
                  {readingPack.heritage.recommendedSequence}
                </p>
              )}
            </div>
          )}

          {readingPack.relatedFestivals.length > 0 && (
            <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-white">Related Major Festivals</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {readingPack.relatedFestivals.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl bg-black/40 border border-white/10 px-3 py-2"
                  >
                    <p className="font-semibold text-white">{f.name}</p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {f.date2027Label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2.5" role="list" aria-label="Offline cached sacred sites">
          {readingPack.sites.map((s, idx) => (
            <article
              key={s.id}
              role="listitem"
              className="temple-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--accent-2)" }}>
                  #{idx + 1} · {s.entityLabel} · {s.deity}
                  {typeof s.legStraightLineKm === "number"
                    ? ` · ~${s.legStraightLineKm} km straight-line`
                    : ""}
                </p>
                <h3 className="font-semibold text-sm sm:text-base text-white">{s.name}</h3>
                <p className="text-xs flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                  <MapPin className="w-3 h-3 shrink-0" />
                  {s.location} ({s.state}, {s.country})
                </p>
                {s.notes && (
                  <p className="text-xs text-white/80 pt-0.5 leading-relaxed">{s.notes}</p>
                )}
                <p className="text-[11px] font-mono text-white/55">
                  Coords: {s.lat.toFixed(4)}, {s.lng.toFixed(4)} · {s.coordinateConfidence}
                </p>
              </div>
              <a
                href={s.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-2 text-xs font-semibold text-white whitespace-nowrap self-start"
              >
                Google Maps
                <ExternalLink className="w-3 h-3" />
              </a>
            </article>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Connection & Service Worker Status */}
      <div
        className={`temple-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isOnline ? "" : "border-amber-400/50"
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 bg-black/45 border"
            style={{ borderColor: isOnline ? "rgba(52,211,153,0.4)" : "rgba(251,191,36,0.5)" }}
          >
            {isOnline ? (
              <Wifi className="w-5 h-5 text-emerald-300" />
            ) : (
              <WifiOff className="w-5 h-5 text-amber-300" />
            )}
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl text-white">
              {isOnline ? "Online · Offline Packs Ready" : "You Are Offline"}
            </h2>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Download selected circuits, heritage details, festival windows, and itineraries to your device.
              Map URLs are cached for quick opening once connectivity returns. No auth tokens or private notes are cached.
              {swReady ? " Service Worker active." : ""}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSaveMajorSeven}
          disabled={batchBusy}
          className="theme-btn shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {batchBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <DownloadCloud className="w-3.5 h-3.5" />
          )}
          Download Major 7
        </button>
      </div>

      {/* Storage Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="temple-card rounded-2xl p-3 text-center">
          <p className="font-display text-xl" style={{ color: "var(--accent-2)" }}>
            {stats.circuitCount}
          </p>
          <p className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Saved Circuits
          </p>
        </div>
        <div className="temple-card rounded-2xl p-3 text-center">
          <p className="font-display text-xl text-white">{stats.planCount}</p>
          <p className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Saved Itineraries
          </p>
        </div>
        <div className="temple-card rounded-2xl p-3 text-center">
          <p className="font-display text-xl text-emerald-300">{stats.totalSites}</p>
          <p className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Sites Cached
          </p>
        </div>
        <div className="temple-card rounded-2xl p-3 text-center">
          <p className="font-display text-xl text-white">{formatBytes(stats.totalBytes)}</p>
          <p className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Data Size
          </p>
        </div>
      </div>

      {/* Saved Offline Packs */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg text-white inline-flex items-center gap-2">
            <HardDrive className="w-4 h-4" style={{ color: "var(--accent-2)" }} />
            Saved on This Device ({packs.length})
          </h3>
          {packs.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove All
            </button>
          )}
        </div>

        {packs.length === 0 ? (
          <div className="temple-card rounded-3xl p-6 text-center">
            <DownloadCloud className="w-9 h-9 mx-auto mb-2 opacity-70" style={{ color: "var(--accent-2)" }} />
            <p className="text-sm font-semibold text-white">No offline packs saved yet</p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              Select any circuit or saved Yatra Planner itinerary below to keep temple details handy on low-signal routes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {packs.map((pack) => {
              const outdated = isPackOutdated(pack);
              const busy = busyId === pack.packId;
              return (
                <div
                  key={pack.packId}
                  className="temple-card rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {pack.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pack.image}
                        alt=""
                        className="w-12 h-12 rounded-xl object-cover object-top border border-white/20 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                          {pack.kind === "circuit" ? "Circuit" : "Itinerary"}
                        </span>
                        {outdated ? (
                          <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                            Update available
                          </span>
                        ) : (
                          <span className="text-[10px] text-white/55">
                            {formatBytes(pack.estimatedBytes)}
                          </span>
                        )}
                      </div>
                      <h4 className="font-semibold text-sm text-white truncate">
                        {pack.title}
                      </h4>
                      <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                        {pack.siteCount} sites · Saved{" "}
                        {new Date(pack.downloadedAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReadingPack(pack)}
                      className="theme-btn flex-1 min-w-[110px] rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Open Guide
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleUpdatePack(pack)}
                      title="Refresh cached data"
                      aria-label={`Update ${pack.title}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      Update
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadPackAsJson(pack)}
                      title="Export offline JSON backup"
                      aria-label={`Export ${pack.title} JSON`}
                      className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 p-1.5 text-white cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemovePack(pack.packId)}
                      title="Remove offline pack"
                      aria-label={`Remove ${pack.title}`}
                      className="rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 p-1.5 text-rose-200 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Yatra Planner Itineraries */}
      {savedPlans.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-lg text-white">
            Your Saved Itineraries ({savedPlans.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedPlans.map((plan) => {
              const pid = `plan:${plan.id}`;
              const isSaved = savedPackIds.has(pid);
              const busy = busyId === pid;
              return (
                <div
                  key={plan.id}
                  className="temple-card rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-white truncate">{plan.name}</p>
                    <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                      {plan.startLabel} · {plan.siteIds.length} stops · {plan.days} day
                      {plan.days === 1 ? "" : "s"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSavePlan(plan)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                      isSaved
                        ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-200"
                        : "theme-btn"
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isSaved ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <DownloadCloud className="w-3.5 h-3.5" />
                    )}
                    {isSaved ? "Update" : "Save Offline"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Available Circuits to Download */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h3 className="font-display text-lg text-white">
            Download Circuits ({availableCircuits.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Filter circuits to download offline"
                placeholder="Search circuits..."
                className="w-full rounded-xl bg-black/45 border border-white/15 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-amber-300/60"
              />
            </div>
            <select
              value={deityFilter}
              onChange={(e) => setDeityFilter(e.target.value as "all" | DeityCategory)}
              aria-label="Filter circuits by deity"
              className="rounded-xl bg-black/55 border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-300/60"
            >
              {DEITY_FILTERS.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#160508] text-white">
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {availableCircuits.map((g) => {
            const pid = `circuit:${g.id}`;
            const isSaved = savedPackIds.has(pid);
            const busy = busyId === pid;
            return (
              <div
                key={g.id}
                className="temple-card rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenGroup(g.id)}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={g.image}
                    alt=""
                    className="w-10 h-10 rounded-xl object-cover object-top border border-white/20 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{g.title}</p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {g.sites.length} sites
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveCircuit(g.id)}
                  aria-label={isSaved ? `Update ${g.title} offline` : `Download ${g.title} offline`}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                    isSaved
                      ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-200"
                      : "bg-white/10 hover:bg-white/20 border border-white/20 text-white"
                  }`}
                >
                  {busy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isSaved ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <DownloadCloud className="w-3.5 h-3.5" />
                  )}
                  {isSaved ? "Saved" : "Save"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
