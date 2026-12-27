"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Filter,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  FESTIVAL_EVENTS,
  type FestivalCalendarSystem,
  type FestivalCategory,
} from "@/data/festivals";
import { DEITY_FILTERS, PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import {
  filterFestivals,
  getCalendarSystemLabel,
  getFestivalLocations,
  MONTH_LABELS,
} from "@/lib/festivalCalendar";
import type { DeityCategory } from "@/types/pilgrimage";

interface FestivalCalendarViewProps {
  onOpenGroup: (groupId: string) => void;
}

const CATEGORY_LABELS: Record<FestivalCategory, string> = {
  festival: "Major Festival",
  pilgrimage_period: "Pilgrimage Season",
  observance: "Sacred Observance",
  temple_utsav: "Temple Utsav",
};

const groupMap = new Map(PILGRIMAGE_GROUPS.map((g) => [g.id, g]));

export function FestivalCalendarView({
  onOpenGroup,
}: FestivalCalendarViewProps) {
  const currentMonth = useMemo(() => new Date().getMonth() + 1, []);
  const [query, setQuery] = useState("");
  const [deityCategory, setDeityCategory] = useState<"all" | DeityCategory>("all");
  const [groupId, setGroupId] = useState<"all" | string>("all");
  const [location, setLocation] = useState<"all" | string>("all");
  const [month, setMonth] = useState<number>(0);
  const [calendarSystem, setCalendarSystem] = useState<"all" | FestivalCalendarSystem>("all");
  const [tentativeOnly, setTentativeOnly] = useState(false);

  const locations = useMemo(() => getFestivalLocations(FESTIVAL_EVENTS), []);

  const results = useMemo(
    () =>
      filterFestivals(FESTIVAL_EVENTS, {
        query,
        deityCategory,
        groupId,
        location,
        month,
        calendarSystem,
        tentativeOnly,
      }),
    [query, deityCategory, groupId, location, month, calendarSystem, tentativeOnly]
  );

  const hasActiveFilters =
    Boolean(query.trim()) ||
    deityCategory !== "all" ||
    groupId !== "all" ||
    location !== "all" ||
    month !== 0 ||
    calendarSystem !== "all" ||
    tentativeOnly;

  const resetFilters = () => {
    setQuery("");
    setDeityCategory("all");
    setGroupId("all");
    setLocation("all");
    setMonth(0);
    setCalendarSystem("all");
    setTentativeOnly(false);
  };

  return (
    <div className="space-y-5">
      {/* Intro & Accuracy Banner */}
      <div
        className="temple-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        role="note"
      >
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 bg-black/40 border"
            style={{ borderColor: "var(--border-color)" }}
          >
            <CalendarDays className="w-5 h-5" style={{ color: "var(--accent-2)" }} />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl text-white">
              Festival & Temple Calendar (2027 Guide)
            </h2>
            <p className="text-xs leading-relaxed mt-0.5" style={{ color: "var(--text-muted)" }}>
              Hindu festivals follow lunisolar (<strong className="text-white">Panchanga</strong>) or solar calendars.
              Lunar, regional, and Himalayan temple opening dates are clearly marked{" "}
              <span className="text-amber-300 font-semibold">Tentative</span> — always verify with the local temple trust or regional Panchangam before travel.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMonth(currentMonth)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
              month === currentMonth
                ? "theme-btn border-transparent"
                : "bg-white/10 border-white/20 text-white hover:bg-white/15"
            }`}
          >
            This Month ({MONTH_LABELS[currentMonth - 1].slice(0, 3)})
          </button>
          <button
            type="button"
            onClick={() => setMonth(0)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
              month === 0
                ? "theme-btn border-transparent"
                : "bg-white/10 border-white/20 text-white hover:bg-white/15"
            }`}
          >
            All Year
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/90">
            <Filter className="w-3.5 h-3.5" style={{ color: "var(--accent-2)" }} />
            Filter Festivals & Pilgrimage Seasons
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reset filters
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search festivals, temples, deities, or locations"
            placeholder="Search festival, temple, city, or deity (e.g., Shivaratri, Kamakhya, Puri)..."
            className="w-full rounded-2xl bg-black/45 border border-white/15 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-amber-300/60"
          />
        </div>

        {/* Dropdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <label className="block">
            <span className="block text-[10px] uppercase tracking-wider mb-1 font-semibold" style={{ color: "var(--text-muted)" }}>
              Deity / Tradition
            </span>
            <select
              value={deityCategory}
              onChange={(e) => setDeityCategory(e.target.value as "all" | DeityCategory)}
              aria-label="Filter by deity"
              className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-300/60"
            >
              {DEITY_FILTERS.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#160508] text-white">
                  {d.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[10px] uppercase tracking-wider mb-1 font-semibold" style={{ color: "var(--text-muted)" }}>
              Pilgrimage Circuit
            </span>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              aria-label="Filter by pilgrimage circuit"
              className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-300/60"
            >
              <option value="all" className="bg-[#160508] text-white">
                All Circuits ({PILGRIMAGE_GROUPS.length})
              </option>
              {PILGRIMAGE_GROUPS.map((g) => (
                <option key={g.id} value={g.id} className="bg-[#160508] text-white">
                  {g.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[10px] uppercase tracking-wider mb-1 font-semibold" style={{ color: "var(--text-muted)" }}>
              Location / Region
            </span>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-label="Filter by location"
              className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-300/60"
            >
              <option value="all" className="bg-[#160508] text-white">
                All Regions
              </option>
              {locations.map((loc) => (
                <option key={loc} value={loc} className="bg-[#160508] text-white">
                  {loc}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[10px] uppercase tracking-wider mb-1 font-semibold" style={{ color: "var(--text-muted)" }}>
              Calendar Type
            </span>
            <select
              value={calendarSystem}
              onChange={(e) =>
                setCalendarSystem(e.target.value as "all" | FestivalCalendarSystem)
              }
              aria-label="Filter by calendar system"
              className="w-full rounded-xl bg-black/55 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-300/60"
            >
              <option value="all" className="bg-[#160508] text-white">
                All Calendars
              </option>
              <option value="lunar_panchanga" className="bg-[#160508] text-white">
                Lunar Panchanga
              </option>
              <option value="solar" className="bg-[#160508] text-white">
                Solar / Fixed Window
              </option>
              <option value="multi_day_season" className="bg-[#160508] text-white">
                Seasonal Opening
              </option>
              <option value="cyclical" className="bg-[#160508] text-white">
                Cyclical (12-yr)
              </option>
            </select>
          </label>
        </div>

        {/* Scrollable Month Selector */}
        <div
          className="flex flex-nowrap overflow-x-auto gap-1.5 pb-1"
          role="group"
          aria-label="Filter by month"
        >
          <button
            type="button"
            onClick={() => setMonth(0)}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
              month === 0
                ? "theme-btn border-transparent"
                : "bg-black/35 border-white/15 text-white/80 hover:bg-white/10"
            }`}
          >
            All
          </button>
          {MONTH_LABELS.map((label, idx) => {
            const mNum = idx + 1;
            const active = month === mNum;
            const isNow = mNum === currentMonth;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setMonth(mNum)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                  active
                    ? "theme-btn border-transparent"
                    : "bg-black/35 border-white/15 text-white/80 hover:bg-white/10"
                }`}
              >
                {label.slice(0, 3)}
                {isNow ? " •" : ""}
              </button>
            );
          })}
        </div>

        {/* Tentative Toggle + Count */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer text-white/90">
            <input
              type="checkbox"
              checked={tentativeOnly}
              onChange={(e) => setTentativeOnly(e.target.checked)}
              className="rounded border-white/30 bg-black/50 accent-amber-400"
            />
            <span>Show tentative / tradition-dependent dates only</span>
          </label>
          <span style={{ color: "var(--text-muted)" }}>
            Showing <strong className="text-white">{results.length}</strong> of{" "}
            {FESTIVAL_EVENTS.length} observances
          </span>
        </div>
      </div>

      {/* Results Grid */}
      {results.length === 0 ? (
        <div className="temple-card rounded-3xl p-8 text-center">
          <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-70" style={{ color: "var(--accent-2)" }} />
          <h3 className="font-display text-xl text-white">No matching festivals found</h3>
          <p className="text-xs mt-1 mb-4" style={{ color: "var(--text-muted)" }}>
            Try clearing one or more filters to browse all 2027 temple festivals and pilgrimage periods.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="theme-btn rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
          >
            Show All Festivals
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="list" aria-label="Festival calendar events">
          {results.map((ev) => (
            <article
              key={ev.id}
              role="listitem"
              className="temple-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="rounded-full bg-white/10 border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    {CATEGORY_LABELS[ev.category]}
                  </span>
                  <span className="rounded-full bg-black/45 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white/85">
                    {getCalendarSystemLabel(ev.calendarSystem)}
                  </span>
                  {ev.isTentative ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/45 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      Tentative / Verify Panchangam
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      Solar Window
                    </span>
                  )}
                </div>

                {/* Title */}
                <div>
                  <p className="font-sanskrit text-xs" style={{ color: "var(--accent-2)" }}>
                    {ev.sanskritName}
                  </p>
                  <h3 className="font-display text-xl text-white leading-snug">
                    {ev.name}
                  </h3>
                </div>

                {/* Date & Location */}
                <div className="rounded-2xl bg-black/35 border border-white/10 p-3 space-y-1.5 text-xs">
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "var(--accent-2)" }} />
                    <div>
                      <p className="font-semibold text-white">{ev.date2027Label}</p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        Traditional window: {ev.typicalWindow}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "var(--accent-3)" }} />
                    <p className="text-white/85">{ev.location}</p>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  {ev.description}
                </p>

                {/* Tradition Note */}
                {ev.traditionNote && (
                  <p className="text-[11px] leading-relaxed rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-amber-100/90">
                    <strong className="text-amber-200">Regional / Tradition Note:</strong>{" "}
                    {ev.traditionNote}
                  </p>
                )}

                {/* Featured Temples */}
                {ev.siteNames.length > 0 && (
                  <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    <strong className="text-white/90">Key Temples / Places:</strong>{" "}
                    {ev.siteNames.join(" · ")}
                  </p>
                )}
              </div>

              {/* Footer: Circuit Buttons & Real Sources */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                {ev.groupIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {ev.groupIds.slice(0, 3).map((gid) => {
                      const g = groupMap.get(gid);
                      if (!g) return null;
                      return (
                        <button
                          key={gid}
                          type="button"
                          onClick={() => onOpenGroup(gid)}
                          className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-white transition cursor-pointer"
                        >
                          {g.title}
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {ev.sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-white/55 font-medium">Sources:</span>
                    {ev.sources.map((src) =>
                      src.url ? (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-amber-200 hover:text-amber-100 underline-offset-2 hover:underline"
                        >
                          {src.publisher || src.title}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : null
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
