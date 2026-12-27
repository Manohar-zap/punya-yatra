"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  Map as MapIcon,
  Plus,
  Route,
  Share2,
  Trash2,
} from "lucide-react";
import { PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import {
  ALL_CATALOG_SITES,
  getEntityTypeLabel,
  searchCatalogSites,
  type CatalogSite,
} from "@/lib/catalog";
import { formatDistance, POPULAR_CITIES } from "@/lib/geo";
import {
  computePlanSummary,
  decodeShareablePlan,
  deduplicateSitesByCanonical,
  encodeShareablePlan,
  loadSavedPlans,
  orderStopsNearestStraightLine,
  persistSavedPlans,
  type SavedYatraPlan,
} from "@/lib/yatraPlanner";
import type { UserLocation } from "@/types/pilgrimage";

const SITE_BY_ID = new Map(ALL_CATALOG_SITES.map((s) => [s.id, s]));
const VALID_IDS = new Set(ALL_CATALOG_SITES.map((s) => s.id));

interface YatraPlannerViewProps {
  userLocation: UserLocation | null;
  onNotify: (msg: string) => void;
}

export function YatraPlannerView({ userLocation, onNotify }: YatraPlannerViewProps) {
  const [planName, setPlanName] = useState("My Sacred Yatra");
  const [startCity, setStartCity] = useState(() =>
    userLocation
      ? { label: userLocation.label, lat: userLocation.lat, lng: userLocation.lng }
      : POPULAR_CITIES[0]
  );
  const [days, setDays] = useState(7);
  const [selectedSiteIds, setSelectedSiteIds] = useState<string[]>([
    "jyo-1",
    "cd-2",
    "jyo-10",
  ]);
  const [circuitToAdd, setCircuitToAdd] = useState("");
  const [siteQuery, setSiteQuery] = useState("");
  const [savedPlans, setSavedPlans] = useState<SavedYatraPlan[]>([]);
  const [copiedKey, setCopiedKey] = useState<"share" | "itinerary" | null>(null);
  const [focusedSiteId, setFocusedSiteId] = useState<string | null>(null);

  useEffect(() => {
    setSavedPlans(loadSavedPlans());
    // Load shared plan if present in URL (?plan=...)
    try {
      const sp = new URLSearchParams(window.location.search);
      const shared = sp.get("plan");
      if (shared) {
        const decoded = decodeShareablePlan(shared, VALID_IDS);
        if (decoded) {
          setPlanName(decoded.name);
          setStartCity({
            label: decoded.startLabel,
            lat: decoded.startLat,
            lng: decoded.startLng,
          });
          setDays(decoded.days);
          setSelectedSiteIds(decoded.siteIds);
          onNotify(`Loaded shared itinerary: ${decoded.name}`);
        }
      }
    } catch {
      // ignore invalid shared URL
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const orderedSites = useMemo(() => {
    const raw = selectedSiteIds
      .map((id) => SITE_BY_ID.get(id))
      .filter((s): s is CatalogSite => Boolean(s));
    return deduplicateSitesByCanonical(raw);
  }, [selectedSiteIds]);

  const summary = useMemo(
    () => computePlanSummary(orderedSites, startCity.lat, startCity.lng, days),
    [orderedSites, startCity.lat, startCity.lng, days]
  );

  const searchMatches = useMemo(() => {
    if (siteQuery.trim().length < 2) return [];
    return searchCatalogSites({ query: siteQuery, limit: 8 });
  }, [siteQuery]);

  // SVG bounding-box projection for zero-dependency offline/reliable route visualization
  const mapProjection = useMemo(() => {
    const pts = [
      { lat: startCity.lat, lng: startCity.lng },
      ...summary.stops.map((st) => ({ lat: st.site.lat, lng: st.site.lng })),
    ];
    let minLat = Math.min(...pts.map((p) => p.lat));
    let maxLat = Math.max(...pts.map((p) => p.lat));
    let minLng = Math.min(...pts.map((p) => p.lng));
    let maxLng = Math.max(...pts.map((p) => p.lng));
    const latPad = Math.max(1.2, (maxLat - minLat) * 0.16);
    const lngPad = Math.max(1.2, (maxLng - minLng) * 0.16);
    minLat -= latPad;
    maxLat += latPad;
    minLng -= lngPad;
    maxLng += lngPad;
    const W = 600;
    const H = 340;
    const project = (lat: number, lng: number) => ({
      x: ((lng - minLng) / Math.max(0.01, maxLng - minLng)) * (W - 60) + 30,
      y: H - (((lat - minLat) / Math.max(0.01, maxLat - minLat)) * (H - 60) + 30),
    });
    return { W, H, project };
  }, [startCity, summary.stops]);

  const handleAddCircuit = () => {
    if (!circuitToAdd) return;
    const group = PILGRIMAGE_GROUPS.find((g) => g.id === circuitToAdd);
    if (!group) return;
    if (group.sites.length > 35) {
      onNotify(`${group.title} has ${group.sites.length} shrines — add specific stops via search below.`);
      return;
    }
    const merged = deduplicateSitesByCanonical([
      ...orderedSites,
      ...group.sites
        .map((s) => SITE_BY_ID.get(s.id))
        .filter((x): x is CatalogSite => Boolean(x)),
    ]);
    setSelectedSiteIds(merged.map((s) => s.id));
    setCircuitToAdd("");
    onNotify(`Added ${group.title} (duplicates automatically merged)`);
  };

  const handleAutoOrder = () => {
    const next = orderStopsNearestStraightLine(orderedSites, startCity.lat, startCity.lng);
    setSelectedSiteIds(next.map((s) => s.id));
    onNotify("Sorted by straight-line proximity (domestic first, cross-border separated)");
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedSites.length) return;
    const next = orderedSites.map((s) => s.id);
    [next[index], next[target]] = [next[target], next[index]];
    setSelectedSiteIds(next);
  };

  const handleRemove = (siteId: string) => {
    setSelectedSiteIds((prev) => prev.filter((id) => id !== siteId));
  };

  const handleAddSite = (site: CatalogSite) => {
    if (orderedSites.some((s) => s.canonicalPlaceId === site.canonicalPlaceId)) {
      onNotify(`${site.name} is already in your itinerary.`);
      return;
    }
    setSelectedSiteIds([...orderedSites.map((s) => s.id), site.id]);
    setSiteQuery("");
    onNotify(`Added ${site.name}`);
  };

  const handleSavePlan = () => {
    if (orderedSites.length === 0) {
      onNotify("Add at least one sacred site before saving.");
      return;
    }
    const now = new Date().toISOString();
    const newPlan: SavedYatraPlan = {
      id: `plan-${Date.now()}`,
      name: planName.trim() || "My Sacred Yatra",
      startLabel: startCity.label,
      startLat: startCity.lat,
      startLng: startCity.lng,
      days,
      siteIds: orderedSites.map((s) => s.id),
      createdAt: now,
      updatedAt: now,
    };
    const next = [newPlan, ...savedPlans].slice(0, 25);
    setSavedPlans(next);
    persistSavedPlans(next);
    onNotify(`Saved plan "${newPlan.name}" on this device`);
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedPlans.filter((p) => p.id !== id);
    setSavedPlans(next);
    persistSavedPlans(next);
  };

  const handleExportPlanJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      planName: planName.trim() || "My Sacred Yatra",
      startCity,
      durationDays: days,
      distanceNote:
        "Straight-line geographic distance (Haversine) only — actual road distance and travel time vary.",
      totalStraightLineKm: Number(summary.totalStraightLineKm.toFixed(1)),
      hasInternationalStops: summary.hasInternationalStops,
      stops: summary.stops.map((st) => ({
        order: st.order,
        siteId: st.site.id,
        canonicalPlaceId: st.site.canonicalPlaceId,
        name: st.site.name,
        entityType: st.site.resolvedEntityType,
        country: st.site.country,
        state: st.site.state,
        legStraightLineKm: Number(st.legStraightLineKm.toFixed(1)),
        mapsUrl: st.site.mapsUrl,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yatra-plan-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported itinerary as JSON.");
  };

  const handleCopyShareLink = async () => {
    const token = encodeShareablePlan({
      name: planName,
      startLabel: startCity.label,
      startLat: startCity.lat,
      startLng: startCity.lng,
      days,
      siteIds: orderedSites.map((s) => s.id),
    });
    const url = `${window.location.origin}/?plan=${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey("share");
      onNotify("Read-only itinerary share link copied!");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      onNotify("Could not copy link automatically.");
    }
  };

  const handleCopyItinerary = async () => {
    const lines = [
      `${planName} (${summary.stops.length} stops · ${days} days)`,
      `Start: ${startCity.label}`,
      `Total straight-line distance: ${formatDistance(summary.totalStraightLineKm)} (approximate; actual road distance will be longer)`,
      "",
      ...summary.stops.map(
        (st) =>
          `${st.order}. ${st.site.name} (${getEntityTypeLabel(st.site.resolvedEntityType)}) — ${st.site.location} [+${formatDistance(st.legStraightLineKm)} straight-line]\n   ${st.site.mapsUrl}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedKey("itinerary");
      onNotify("Itinerary copied to clipboard!");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      onNotify("Could not copy itinerary automatically.");
    }
  };

  const startPt = mapProjection.project(startCity.lat, startCity.lng);
  const polylinePoints = [
    `${startPt.x},${startPt.y}`,
    ...summary.stops.map((st) => {
      const p = mapProjection.project(st.site.lat, st.site.lng);
      return `${p.x},${p.y}`;
    }),
  ].join(" ");

  return (
    <div className="space-y-6">
      {/* Configuration Header */}
      <div className="temple-card rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-widest font-bold" style={{ color: "var(--accent-2)" }}>
              Yatra Planner · Zero-Cost Edition
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-white leading-tight">
              Build Your Sacred Itinerary
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-muted)" }}>
              Combine circuits or individual shrines. Distances shown are <strong>straight-line geographic estimates</strong> (Haversine) — not road driving distances or travel times.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSavePlan}
              className="theme-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold hover:brightness-110 transition cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" /> Save Plan
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              disabled={summary.stops.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-3 py-2 text-xs font-semibold text-white disabled:opacity-45 transition cursor-pointer"
            >
              {copiedKey === "share" ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              Share Link
            </button>
            <button
              type="button"
              onClick={handleExportPlanJson}
              disabled={summary.stops.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-3 py-2 text-xs font-semibold text-white disabled:opacity-45 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--accent-2)" }}>
              Plan Name
            </label>
            <input
              type="text"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              maxLength={60}
              className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-white/50"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--accent-2)" }}>
              Starting City
            </label>
            <select
              value={startCity.label}
              onChange={(e) => {
                const picked =
                  (userLocation && userLocation.label === e.target.value
                    ? userLocation
                    : POPULAR_CITIES.find((c) => c.label === e.target.value)) ??
                  POPULAR_CITIES[0];
                setStartCity({ label: picked.label, lat: picked.lat, lng: picked.lng });
              }}
              className="w-full rounded-xl bg-black/50 border border-white/20 px-3 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-white/50"
            >
              {userLocation && (
                <option value={userLocation.label}>My Location: {userLocation.label}</option>
              )}
              {POPULAR_CITIES.map((c) => (
                <option key={c.label} value={c.label}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--accent-2)" }}>
              Duration (Days)
            </label>
            <input
              type="number"
              min={1}
              max={90}
              value={days}
              onChange={(e) => setDays(Math.max(1, Math.min(90, Number(e.target.value) || 1)))}
              className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-white/50"
            />
          </div>
        </div>

        {/* Add Circuit / Individual Shrine */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="flex gap-2">
            <select
              value={circuitToAdd}
              onChange={(e) => setCircuitToAdd(e.target.value)}
              className="flex-1 min-w-0 rounded-xl bg-black/50 border border-white/20 px-3 py-2 text-base sm:text-sm text-white focus:outline-none"
            >
              <option value="">+ Add an entire circuit…</option>
              {PILGRIMAGE_GROUPS.filter((g) => g.sites.length <= 35).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.sites.length} sites)
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddCircuit}
              disabled={!circuitToAdd}
              className="shrink-0 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              Add
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              value={siteQuery}
              onChange={(e) => setSiteQuery(e.target.value)}
              placeholder="+ Search individual shrine, city, river…"
              className="w-full rounded-xl bg-black/40 border border-white/20 px-3 py-2 text-base sm:text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/50"
            />
            {searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-20 rounded-2xl bg-[#0b0d14]/98 border border-white/20 shadow-2xl overflow-hidden max-h-64 overflow-y-auto">
                {searchMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleAddSite(m)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-white/10 flex items-center justify-between gap-2 border-b border-white/10 last:border-b-0 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{m.name}</p>
                      <p className="text-[11px] text-white/65 truncate">
                        {m.groupTitle} · {m.state}, {m.country}
                      </p>
                    </div>
                    <Plus className="w-4 h-4 shrink-0" style={{ color: "var(--accent-2)" }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Summary Stats + Map */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg text-white flex items-center gap-2">
              <MapIcon className="w-4 h-4" style={{ color: "var(--accent-2)" }} />
              Straight-Line Route Map
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAutoOrder}
                disabled={summary.stops.length < 2}
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-45 cursor-pointer"
              >
                <Route className="w-3.5 h-3.5" /> Sort by Straight-Line Proximity
              </button>
              <button
                type="button"
                onClick={handleCopyItinerary}
                disabled={summary.stops.length === 0}
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-45 cursor-pointer"
              >
                {copiedKey === "itinerary" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy Text
              </button>
            </div>
          </div>

          {summary.hasInternationalStops && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs text-amber-100 flex items-start gap-2">
              <Globe2 className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                <strong>Cross-border stops detected</strong> ({summary.internationalCountries.join(", ")}). Plan visas, border permits, and flights separately — straight-line distances do not reflect transit requirements.
              </span>
            </div>
          )}

          <div className="rounded-2xl bg-black/50 border border-white/15 overflow-hidden">
            <svg viewBox={`0 0 ${mapProjection.W} ${mapProjection.H}`} className="w-full h-auto block">
              <rect x={0} y={0} width={mapProjection.W} height={mapProjection.H} fill="rgba(5,8,16,0.9)" />
              {/* Subtle coordinate grid */}
              {[1, 2, 3, 4].map((i) => (
                <line
                  key={`h-${i}`}
                  x1={0}
                  y1={(mapProjection.H / 5) * i}
                  x2={mapProjection.W}
                  y2={(mapProjection.H / 5) * i}
                  stroke="rgba(255,255,255,0.06)"
                />
              ))}
              {[1, 2, 3, 4, 5].map((i) => (
                <line
                  key={`v-${i}`}
                  x1={(mapProjection.W / 6) * i}
                  y1={0}
                  x2={(mapProjection.W / 6) * i}
                  y2={mapProjection.H}
                  stroke="rgba(255,255,255,0.06)"
                />
              ))}

              {/* Straight-line dashed route */}
              {summary.stops.length > 0 && (
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#F6D776"
                  strokeWidth={2}
                  strokeDasharray="6 5"
                  opacity={0.75}
                />
              )}

              {/* Start point */}
              <g>
                <circle cx={startPt.x} cy={startPt.y} r={9} fill="#10B981" stroke="#fff" strokeWidth={2} />
                <text x={startPt.x} y={startPt.y - 14} textAnchor="middle" fill="#A7F3D0" fontSize={11} fontWeight="bold">
                  START
                </text>
              </g>

              {/* Stop pins */}
              {summary.stops.map((st) => {
                const pt = mapProjection.project(st.site.lat, st.site.lng);
                const focused = focusedSiteId === st.site.id;
                return (
                  <g
                    key={st.site.id}
                    className="cursor-pointer"
                    onClick={() => setFocusedSiteId(focused ? null : st.site.id)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={focused ? 13 : 10}
                      fill={st.isInternational ? "#F59E0B" : "#38BDF8"}
                      stroke="#fff"
                      strokeWidth={2}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 3.5}
                      textAnchor="middle"
                      fill="#0b0f19"
                      fontSize={10}
                      fontWeight="bold"
                    >
                      {st.order}
                    </text>
                    {focused && (
                      <text
                        x={pt.x}
                        y={pt.y - 18}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={11}
                        fontWeight="bold"
                      >
                        {st.site.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-black/35 border border-white/10 py-2.5 px-2">
              <p className="font-display text-lg text-white leading-none">{summary.stops.length}</p>
              <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--text-muted)" }}>
                Unique Stops
              </p>
            </div>
            <div className="rounded-xl bg-black/35 border border-white/10 py-2.5 px-2">
              <p className="font-display text-lg leading-none" style={{ color: "var(--accent-2)" }}>
                {formatDistance(summary.totalStraightLineKm)}
              </p>
              <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--text-muted)" }}>
                Straight-Line
              </p>
            </div>
            <div className="rounded-xl bg-black/35 border border-white/10 py-2.5 px-2">
              <p className="font-display text-lg text-emerald-300 leading-none">
                {summary.estimatedStopsPerDay}
              </p>
              <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "var(--text-muted)" }}>
                Stops / Day
              </p>
            </div>
          </div>
        </div>

        {/* Ordered Stop List */}
        <div className="temple-card rounded-3xl p-4 space-y-2.5 max-h-[540px] overflow-y-auto">
          <h3 className="font-display text-lg text-white px-1">Ordered Stops ({summary.stops.length})</h3>
          {summary.stops.length === 0 ? (
            <p className="text-xs text-center py-8" style={{ color: "var(--text-muted)" }}>
              No stops selected yet. Add a circuit or search for a shrine above.
            </p>
          ) : (
            summary.stops.map((st, idx) => (
              <div
                key={st.site.id}
                className={`rounded-2xl p-3 border transition ${
                  focusedSiteId === st.site.id
                    ? "bg-white/10 border-white/45"
                    : "bg-black/35 border-white/15"
                }`}
                onClick={() => setFocusedSiteId(st.site.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span
                        className="inline-flex w-5 h-5 rounded-full items-center justify-center text-[10px] font-bold text-[#0b0f19] shrink-0"
                        style={{ background: st.isInternational ? "#F59E0B" : "#38BDF8" }}
                      >
                        {st.order}
                      </span>
                      <span className="truncate">{st.site.name}</span>
                    </p>
                    <p className="text-[11px] mt-0.5 truncate" style={{ color: "var(--text-muted)" }}>
                      {getEntityTypeLabel(st.site.resolvedEntityType)} · {st.site.state}, {st.site.country}
                    </p>
                    <p className="text-[10px] mt-1 text-amber-200/90">
                      +{formatDistance(st.legStraightLineKm)} straight-line
                      {st.isInternational ? " · Cross-border" : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleMove(idx, -1); }}
                      disabled={idx === 0}
                      aria-label="Move stop up"
                      className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleMove(idx, 1); }}
                      disabled={idx === summary.stops.length - 1}
                      aria-label="Move stop down"
                      className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleRemove(st.site.id); }}
                      aria-label="Remove stop"
                      className="p-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2">
                  <a
                    href={st.site.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold underline-offset-2 hover:underline"
                    style={{ color: "var(--accent-2)" }}
                  >
                    Open in Google Maps <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Saved Plans on Device */}
      {savedPlans.length > 0 && (
        <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-3">
          <h3 className="font-display text-lg text-white">Saved Yatra Plans ({savedPlans.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedPlans.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-black/35 border border-white/15 p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-white truncate">{p.name}</p>
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {p.siteIds.length} stops · {p.days} days · from {p.startLabel}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPlanName(p.name);
                      setStartCity({ label: p.startLabel, lat: p.startLat, lng: p.startLng });
                      setDays(p.days);
                      setSelectedSiteIds(p.siteIds);
                      onNotify(`Opened "${p.name}"`);
                    }}
                    className="flex-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(p.id)}
                    aria-label="Delete saved plan"
                    className="rounded-lg bg-rose-500/15 hover:bg-rose-500/30 p-1.5 text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
