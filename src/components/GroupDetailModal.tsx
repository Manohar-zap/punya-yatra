"use client";

import { useMemo, useState } from "react";
import {
  Award,
  BookmarkPlus,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  DownloadCloud,
  ExternalLink,
  List,
  Lock,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { DEITY_FILTERS } from "@/data/pilgrimages";
import { SHARED_MAPS_LIST_URLS } from "@/data/sharedMapsLists";
import { getCircuitHeritage } from "@/lib/catalog";
import {
  buildCircuitOfflinePack,
  loadOfflinePacks,
  removeOfflinePack,
  saveOfflinePack,
} from "@/lib/offlineYatra";
import { CIRCUIT_SCOPE_NOTES } from "@/lib/trust";
import type {
  DeityCategory,
  PilgrimageGroup,
  SacredSite,
  SubGroupTag,
  UserLocation,
  VisitRecord,
} from "@/types/pilgrimage";
import { formatDistance, haversineKm } from "@/lib/geo";

interface GroupDetailModalProps {
  group: PilgrimageGroup;
  visits: Record<string, VisitRecord>;
  userLocation: UserLocation | null;
  isSignedIn: boolean;
  onRequireAuth: () => void;
  onToggleVisit: (site: SacredSite, verifiedByGps?: boolean) => void;
  onUpdateNote: (siteId: string, note: string) => void;
  onUpdateVisitDate?: (siteId: string, dateIso: string) => void;
  showAllLocations?: boolean;
  onShowAllLocationsChange?: (show: boolean) => void;
  onOpenBadge: (group: PilgrimageGroup) => void;
  onClose: () => void;
}

export function GroupDetailModal({
  group,
  visits,
  userLocation,
  isSignedIn,
  onRequireAuth,
  onToggleVisit,
  onUpdateNote,
  onUpdateVisitDate,
  showAllLocations: controlledShowAll,
  onShowAllLocationsChange,
  onOpenBadge,
  onClose,
}: GroupDetailModalProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "visited" | "remaining">("all");
  const [subFilter, setSubFilter] = useState<"All" | SubGroupTag>("All");
  const [deityFilter, setDeityFilter] = useState<"all" | DeityCategory>("all");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [internalShowAll, setInternalShowAll] = useState(false);
  const showAllLocations = controlledShowAll ?? internalShowAll;
  const setShowAllLocations = (next: boolean | ((v: boolean) => boolean)) => {
    const value = typeof next === "function" ? next(showAllLocations) : next;
    if (onShowAllLocationsChange) {
      onShowAllLocationsChange(value);
    } else {
      setInternalShowAll(value);
    }
  };
  const [copiedList, setCopiedList] = useState(false);
  const [showHeritage, setShowHeritage] = useState(false);
  const [isSavedOffline, setIsSavedOffline] = useState(() =>
    loadOfflinePacks().some((p) => p.packId === `circuit:${group.id}`)
  );
  const [offlineBusy, setOfflineBusy] = useState(false);
  const sharedListUrl = SHARED_MAPS_LIST_URLS[group.id] ?? null;
  const heritage = useMemo(() => getCircuitHeritage(group.id), [group.id]);
  const todayStr = new Date().toISOString().slice(0, 10);

  const handleToggleOffline = async () => {
    setOfflineBusy(true);
    try {
      const packId = `circuit:${group.id}`;
      if (isSavedOffline) {
        await removeOfflinePack(packId);
        setIsSavedOffline(false);
      } else {
        const pack = buildCircuitOfflinePack(group.id);
        if (pack) {
          const { ok } = await saveOfflinePack(pack);
          if (ok) setIsSavedOffline(true);
        }
      }
    } finally {
      setOfflineBusy(false);
    }
  };

  const handleCopyAllLocations = async () => {
    const lines = group.sites.map(
      (s, i) => `${i + 1}. ${s.name} — ${s.location}\n   ${s.mapsUrl}`
    );
    const text = `${group.title} (${group.sites.length} sacred sites)\n\n${lines.join("\n\n")}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedList(true);
      setTimeout(() => setCopiedList(false), 2200);
    } catch {
      // ignore clipboard errors gracefully
    }
  };

  const mapBatches = useMemo(() => {
    const size = 10;
    const batches: Array<{ label: string; url: string }> = [];
    const maxSites = Math.min(group.sites.length, 30);
    for (let i = 0; i < maxSites; i += size) {
      const slice = group.sites.slice(i, Math.min(i + size, group.sites.length));
      const coords = slice.map((s) => `${s.lat},${s.lng}`).join("/");
      const label =
        group.sites.length <= size
          ? `Open All ${group.sites.length} in Maps`
          : `Open ${i + 1}–${i + slice.length} in Maps`;
      batches.push({
        label,
        url: `https://www.google.com/maps/dir/${coords}`,
      });
    }
    return batches;
  }, [group.sites]);

  const hasSubTags = useMemo(
    () => group.sites.some((s) => s.subTags && s.subTags.length > 0),
    [group.sites]
  );

  const groupDeityOptions = useMemo(() => {
    const present = new Set(group.sites.map((s) => s.deityCategory));
    return present.size > 1
      ? DEITY_FILTERS.filter((d) => d.id === "all" || present.has(d.id))
      : [];
  }, [group.sites]);

  const completedCount = useMemo(
    () => group.sites.filter((s) => Boolean(visits[s.id])).length,
    [group.sites, visits]
  );
  const verifiedCount = useMemo(
    () => group.sites.filter((s) => Boolean(visits[s.id]?.verifiedByGps)).length,
    [group.sites, visits]
  );
  const totalCount = group.sites.length;
  const pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  const isGoldUnlocked = verifiedCount >= totalCount && totalCount > 0;
  const isUnlocked = completedCount >= totalCount && totalCount > 0;

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    const mapped = group.sites
      .map((s) => ({
        site: s,
        distance: userLocation
          ? haversineKm(userLocation.lat, userLocation.lng, s.lat, s.lng)
          : null,
      }))
      .filter(({ site }) => {
        if (statusFilter === "visited" && !visits[site.id]) return false;
        if (statusFilter === "remaining" && visits[site.id]) return false;
        if (subFilter !== "All" && !site.subTags?.includes(subFilter)) return false;
        if (deityFilter !== "all" && site.deityCategory !== deityFilter) return false;
        if (q) {
          return (
            site.name.toLowerCase().includes(q) ||
            site.location.toLowerCase().includes(q) ||
            site.state.toLowerCase().includes(q) ||
            site.deity.toLowerCase().includes(q)
          );
        }
        return true;
      });

    if (userLocation) {
      mapped.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    }
    return mapped;
  }, [group.sites, search, statusFilter, subFilter, deityFilter, userLocation, visits]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-5 overscroll-contain"
      onClick={onClose}
    >
      <div
        className="temple-card relative w-full max-w-4xl rounded-t-3xl sm:rounded-3xl flex flex-col max-h-[94dvh] sm:max-h-[92dvh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with crisp full-bleed painting as light overlay */}
        <div className="relative shrink-0 p-4 sm:p-6 border-b border-white/15 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={group.image}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-[50%_20%] opacity-60 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(125deg, rgba(6,8,14,0.72) 0%, rgba(10,12,20,0.38) 52%, rgba(6,8,14,0.62) 100%)",
            }}
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close group details"
            className="absolute right-4 top-4 z-30 rounded-full bg-black/45 border border-white/15 p-2 text-white/85 hover:text-white hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pr-10">
            <div className="flex items-start gap-3 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={group.image}
                alt={group.title}
                className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl object-cover object-[50%_20%] border border-white/40 shadow-xl shrink-0"
              />
              <div className="min-w-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                <p className="font-sanskrit text-xs sm:text-sm truncate" style={{ color: "var(--accent-2)" }}>
                  {group.sanskritTitle}
                </p>
                <h2 className="font-display text-xl sm:text-3xl text-gold-gradient leading-tight">
                  {group.title}
                </h2>
                <p className="hidden sm:block text-xs sm:text-sm mt-1 max-w-xl text-white/90">
                  {group.description}
                </p>
                {CIRCUIT_SCOPE_NOTES[group.id] && (
                  <p className="hidden sm:block text-[11px] mt-1 max-w-xl text-amber-200/90">
                    Tradition note: {CIRCUIT_SCOPE_NOTES[group.id].expectedNote}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
              {sharedListUrl && (
                <a
                  href={sharedListUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open this complete list in Google Maps and tap Save once"
                  className="theme-btn inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 sm:px-3.5 text-xs sm:text-sm font-bold shrink-0 hover:brightness-110 transition shadow-lg whitespace-nowrap"
                >
                  <BookmarkPlus className="w-4 h-4 shrink-0" />
                  Save List
                </a>
              )}

              <button
                type="button"
                disabled={offlineBusy}
                onClick={handleToggleOffline}
                title={
                  isSavedOffline
                    ? "Saved for offline access — click to remove"
                    : "Download this circuit for offline access"
                }
                aria-label={
                  isSavedOffline
                    ? "Remove circuit from offline storage"
                    : "Save circuit for offline access"
                }
                className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs sm:text-sm font-bold shrink-0 transition cursor-pointer whitespace-nowrap border disabled:opacity-60 ${
                  isSavedOffline
                    ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/30"
                    : "bg-white/10 border-white/25 text-white hover:bg-white/20"
                }`}
              >
                {isSavedOffline ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <DownloadCloud className="w-4 h-4 shrink-0" />
                )}
                {isSavedOffline ? "Offline Ready" : "Save Offline"}
              </button>

              <button
                onClick={() => onOpenBadge(group)}
                className={`flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 sm:px-4 text-xs sm:text-sm font-bold shrink-0 transition cursor-pointer whitespace-nowrap ${
                  !sharedListUrl ? "col-span-2" : ""
                } ${
                  isUnlocked
                    ? "gold-shimmer text-[#1A0609] shadow-lg"
                    : completedCount >= 1
                    ? "bg-white/15 border border-white/40 text-white hover:bg-white/25"
                    : "bg-white/10 border border-white/25 text-white hover:bg-white/20"
                }`}
              >
                {isGoldUnlocked ? (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0" />
                    Share Gold Seal
                  </>
                ) : isUnlocked && verifiedCount > 0 ? (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0" />
                    Share Seal
                  </>
                ) : isUnlocked ? (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0" />
                    Share Silver Seal
                  </>
                ) : completedCount >= 1 ? (
                  <>
                    <Award className="w-4 h-4 shrink-0" />
                    Share Milestone
                  </>
                ) : (
                  <>
                    <Award className="w-4 h-4 shrink-0" />
                    Preview Badge
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="relative z-10 mt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#FDF4DF]">
                {completedCount} of {totalCount} sacred sites completed
                {isUnlocked && " — Badge Unlocked!"}
              </span>
              <span className="text-[#F6D776] font-bold">{pct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-black/50 overflow-hidden border border-[#D4AF37]/20">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${group.accentSecondary}, ${group.accent}, #F6D776)`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-white/10 bg-black/25 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search temple, city, state, or deity…"
                className="w-full rounded-xl bg-black/40 border border-[#D4AF37]/25 pl-9 pr-3 py-2 text-base sm:text-sm text-[#FDF4DF] placeholder:text-[#D7C2A3]/50 focus:outline-none focus:border-[#F6D776]"
              />
            </div>
            <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 pb-0.5 sm:pb-0">
              {(["all", "remaining", "visited"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setShowAllLocations(false);
                    setStatusFilter(tab);
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold capitalize border transition cursor-pointer ${
                    !showAllLocations && statusFilter === tab
                      ? "bg-[#FF9933]/20 border-[#F6D776] text-[#FDF4DF]"
                      : "bg-white/5 border-white/10 text-[#D7C2A3] hover:bg-white/10"
                  }`}
                >
                  {tab}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setShowHeritage(false);
                  setShowAllLocations((v) => !v);
                }}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition cursor-pointer ${
                  showAllLocations
                    ? "bg-[#D4AF37]/25 border-[#F6D776] text-[#FDF4DF]"
                    : "bg-white/10 border-white/25 text-white hover:bg-white/20"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                {showAllLocations ? "Back to Checklist" : `All Locations (${totalCount})`}
              </button>
              {heritage && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAllLocations(false);
                    setShowHeritage((v) => !v);
                  }}
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition cursor-pointer ${
                    showHeritage
                      ? "bg-amber-400/25 border-amber-300 text-amber-100"
                      : "bg-white/10 border-white/25 text-white hover:bg-white/20"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Heritage
                </button>
              )}
            </div>
          </div>

          {hasSubTags && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#D7C2A3]/70 mr-1">
                Tradition:
              </span>
              {(["All", "Adi", "Maha", "51 Shakti"] as const).map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSubFilter(tag)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                    subFilter === tag
                      ? "bg-[#EC4899]/25 border-[#F472B6] text-[#FDF4DF]"
                      : "bg-white/5 border-white/10 text-[#D7C2A3] hover:bg-white/10"
                  }`}
                >
                  {tag}
                </button>
              ))}
              {userLocation && (
                <span className="ml-auto text-[11px] text-[#F6D776] flex items-center gap-1">
                  <Navigation className="w-3 h-3" /> Sorted by nearest
                </span>
              )}
            </div>
          )}

          {groupDeityOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#D7C2A3]/70 mr-1">
                Deity:
              </span>
              {groupDeityOptions.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDeityFilter(d.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                    deityFilter === d.id
                      ? "bg-[#D4AF37]/25 border-[#F6D776] text-[#FDF4DF]"
                      : "bg-white/5 border-white/10 text-[#D7C2A3] hover:bg-white/10"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Site List / Heritage / All Locations Save View */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-2.5">
          {showHeritage && heritage ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-black/35 border border-amber-400/30 p-4 space-y-3 text-xs sm:text-sm leading-relaxed text-white/90">
                <div>
                  <h3 className="font-display text-lg text-[#F6D776]">Origin &amp; Sacred Context</h3>
                  <p className="mt-1 text-white/85">{heritage.origin}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                    Tradition vs Documented History
                  </h4>
                  <p className="mt-1 text-white/80">{heritage.traditionVsHistory}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                    Geographic Coverage
                  </h4>
                  <p className="mt-1 text-white/80">{heritage.geography}</p>
                </div>
                {heritage.variations && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                      Traditional Variations
                    </h4>
                    <p className="mt-1 text-amber-100/90">{heritage.variations}</p>
                  </div>
                )}
                {heritage.recommendedSequence && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                      Established Sequence
                    </h4>
                    <p className="mt-1 text-white/85">{heritage.recommendedSequence}</p>
                  </div>
                )}
                {heritage.festivals && heritage.festivals.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {heritage.festivals.map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-2 border-t border-white/10">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                    References &amp; Further Reading
                  </h4>
                  <ul className="space-y-1">
                    {heritage.sources.map((src) => (
                      <li key={src.title}>
                        {src.url ? (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-amber-200 hover:underline"
                          >
                            {src.title}
                            {src.publisher ? ` (${src.publisher})` : ""}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-white/80">{src.title}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : showAllLocations ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-black/35 border border-[#D4AF37]/30 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg text-white leading-tight">
                      {sharedListUrl
                        ? `Save All ${totalCount} Locations at Once`
                        : `All ${totalCount} Locations in ${group.title}`}
                    </h3>
                    <p className="text-xs text-[#D7C2A3]">
                      {sharedListUrl
                        ? "Tap the button below to open this complete Google Maps list and press Save once."
                        : "Copy the complete list at once or open stops directly in Google Maps."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {sharedListUrl && (
                      <a
                        href={sharedListUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="theme-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold hover:brightness-110 transition shadow-lg"
                      >
                        <BookmarkPlus className="w-4 h-4" />
                        Open Full List in Google Maps
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyAllLocations}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer shrink-0 ${
                        sharedListUrl
                          ? "bg-white/10 hover:bg-white/20 border border-white/25 text-white"
                          : "theme-btn hover:brightness-110"
                      }`}
                    >
                      {copiedList ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied All {totalCount}!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Full List
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {!sharedListUrl && (
                  <div className="flex flex-wrap gap-2">
                    {mapBatches.map((b) => (
                      <a
                        key={b.label}
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-3 py-1.5 text-xs font-semibold text-white transition"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#F6D776]" />
                        {b.label}
                        <ExternalLink className="w-3 h-3 opacity-80" />
                      </a>
                    ))}
                    {totalCount > 30 && (
                      <span className="self-center text-[11px] text-[#D7C2A3]/80">
                        Showing first 30 in Maps batches — use &ldquo;Copy Full List&rdquo; for all {totalCount}.
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-black/25 border border-white/10 divide-y divide-white/10 overflow-hidden">
                {group.sites.map((s, idx) => (
                  <div
                    key={s.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-white/5 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-white truncate">
                        <span className="text-[#F6D776] mr-1.5">{idx + 1}.</span>
                        {s.name}
                      </p>
                      <p className="text-[11px] text-[#D7C2A3] truncate">
                        {s.location} · {s.lat.toFixed(4)}, {s.lng.toFixed(4)}
                      </p>
                    </div>
                    <a
                      href={s.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/35 px-2.5 py-1 text-[11px] font-semibold text-[#FDF4DF] transition shrink-0"
                    >
                      Save <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          ) : filteredSites.length === 0 ? (
            <p className="text-center py-10 text-sm text-[#D7C2A3]">
              No matching sacred sites found. Try clearing your filters.
            </p>
          ) : (
            filteredSites.map(({ site, distance }) => {
              const visit = visits[site.id];
              const isNear = distance !== null && distance <= 25;
              return (
                <div
                  key={site.id}
                  className={`rounded-2xl p-3.5 sm:p-4 border transition ${
                    visit
                      ? "bg-emerald-950/30 border-emerald-500/40"
                      : "bg-black/30 border-[#D4AF37]/20 hover:border-[#D4AF37]/45"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() =>
                        isSignedIn
                          ? onToggleVisit(site, Boolean(userLocation && isNear))
                          : onRequireAuth()
                      }
                      aria-label={
                        !isSignedIn
                          ? "Sign in with Google to track progress"
                          : visit
                          ? "Mark unvisited"
                          : "Mark visited"
                      }
                      title={
                        !isSignedIn
                          ? "Sign in with Google to verify visit"
                          : visit
                          ? "Remove verified check-in"
                          : "Verify live GPS (within 10 km) to check in"
                      }
                      className="p-1.5 -m-1 shrink-0 cursor-pointer flex items-center justify-center"
                    >
                      {!isSignedIn ? (
                        <Lock className="w-5 h-5 text-white/45 hover:text-white transition" />
                      ) : visit ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <Circle className="w-6 h-6 text-white/55 hover:text-white transition" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`font-semibold text-sm sm:text-base ${
                            visit ? "text-emerald-200" : "text-[#FDF4DF]"
                          }`}
                        >
                          {site.name}
                        </h3>
                        {site.subTags?.map((t) => (
                          <span
                            key={t}
                            className="rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-2 py-0.5 text-[10px] font-semibold text-[#F6D776]"
                          >
                            {t}
                          </span>
                        ))}
                        {visit && (
                          visit.verifiedByGps ? (
                            <span className="rounded-full bg-amber-400/20 border border-amber-300/50 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                              ✦ Gold • GPS Verified
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-300/15 border border-slate-200/40 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                              ◇ Silver • Unverified
                            </span>
                          )
                        )}
                      </div>

                      <p className="text-xs text-[#D7C2A3] mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#FF9933]" />
                          {site.location}
                        </span>
                        <span className="text-[#F6D776]/85">• {site.deity}</span>
                      </p>

                      {site.notes && (
                        <p className="text-[11px] text-[#D7C2A3]/75 italic mt-1">
                          {site.notes}
                        </p>
                      )}

                      {visit && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-emerald-300/90">
                          <span>
                            Visited{" "}
                            {new Date(visit.visitedAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                          {!visit.verifiedByGps && onUpdateVisitDate && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingDateId(editingDateId === site.id ? null : site.id)
                              }
                              className="underline text-slate-200 hover:text-white cursor-pointer"
                            >
                              {editingDateId === site.id ? "Done" : "Edit date"}
                            </button>
                          )}
                          <button
                            onClick={() =>
                              setEditingNoteId(editingNoteId === site.id ? null : site.id)
                            }
                            className="underline text-[#F6D776] hover:text-white cursor-pointer"
                          >
                            {visit.note ? "Edit reflection" : "+ Add reflection"}
                          </button>
                        </div>
                      )}

                      {visit && !visit.verifiedByGps && onUpdateVisitDate && editingDateId === site.id && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="date"
                            value={visit.visitedAt.slice(0, 10)}
                            min="2000-01-01"
                            max={todayStr}
                            onChange={(e) => {
                              if (e.target.value) {
                                onUpdateVisitDate(
                                  site.id,
                                  `${e.target.value}T12:00:00.000Z`
                                );
                              }
                            }}
                            aria-label="Edit Silver visit date"
                            className="rounded-lg bg-black/50 border border-slate-300/40 px-2.5 py-1 text-base sm:text-xs text-slate-100 focus:outline-none focus:border-slate-200"
                          />
                          <span className="text-[10px] text-slate-300/80">
                            Editable (Silver visit)
                          </span>
                        </div>
                      )}

                      {visit && editingNoteId === site.id && (
                        <input
                          type="text"
                          value={visit.note ?? ""}
                          onChange={(e) => onUpdateNote(site.id, e.target.value)}
                          placeholder="Write a memory, darshan note, or prayer…"
                          className="mt-2 w-full rounded-lg bg-black/50 border border-[#D4AF37]/30 px-2.5 py-1.5 text-xs text-[#FDF4DF] focus:outline-none focus:border-[#F6D776]"
                        />
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {distance !== null && (
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isNear
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                              : "bg-white/5 text-[#F6D776] border border-white/10"
                          }`}
                        >
                          {formatDistance(distance)}
                        </span>
                      )}
                      <a
                        href={site.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/35 px-2.5 py-1 text-[11px] font-semibold text-[#FDF4DF] transition"
                      >
                        Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
