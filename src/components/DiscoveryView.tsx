"use client";

import { useMemo, useState } from "react";
import { ExternalLink, MapPin, Search } from "lucide-react";
import {
  getEntityTypeLabel,
  getRelatedCircuitsForSite,
  searchCatalogSites,
} from "@/lib/catalog";
import { getEditorialStatusLabel } from "@/lib/trust";
import type { EditorialStatus, EntityType } from "@/types/pilgrimage";

const ENTITY_FILTER_OPTIONS: Array<{ id: "all" | EntityType; label: string }> = [
  { id: "all", label: "All Types" },
  { id: "temple", label: "Temples" },
  { id: "city", label: "Sacred Cities" },
  { id: "river", label: "Rivers" },
  { id: "lake", label: "Lakes" },
  { id: "tirtha", label: "Confluences" },
  { id: "mountain", label: "Peaks / Hills" },
  { id: "route_waypoint", label: "Waypoints" },
];

const STATUS_FILTER_OPTIONS: Array<{ id: "all" | EditorialStatus; label: string }> = [
  { id: "all", label: "All Statuses" },
  { id: "reviewed", label: "Reviewed" },
  { id: "disputed", label: "Disputed / Variant" },
  { id: "draft", label: "Baseline" },
];

interface DiscoveryViewProps {
  onOpenGroup: (groupId: string) => void;
}

export function DiscoveryView({ onOpenGroup }: DiscoveryViewProps) {
  const [query, setQuery] = useState("");
  const [entityType, setEntityType] = useState<"all" | EntityType>("all");
  const [status, setStatus] = useState<"all" | EditorialStatus>("all");

  const results = useMemo(
    () =>
      searchCatalogSites({
        query,
        entityType,
        editorialStatus: status,
        limit: 48,
      }),
    [query, entityType, status]
  );

  return (
    <div className="space-y-4">
      <div className="temple-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any temple, city, river, deity, circuit, state, or country…"
            aria-label="Global sacred site search"
            className="w-full rounded-2xl bg-black/45 border border-white/20 pl-10 pr-4 py-2.5 text-base sm:text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-white/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-nowrap overflow-x-auto gap-1.5 pb-0.5 flex-1">
            {ENTITY_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEntityType(opt.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                  entityType === opt.id
                    ? "theme-btn border-transparent"
                    : "bg-white/5 border-white/15 text-white/80 hover:bg-white/10"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "all" | EditorialStatus)}
            aria-label="Filter by editorial verification status"
            className="rounded-xl bg-black/50 border border-white/20 px-2.5 py-1.5 text-xs text-white focus:outline-none"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          Showing {results.length} matching record{results.length === 1 ? "" : "s"}
          {results.length === 48 ? " (refined search narrows further)" : ""}.
        </p>
      </div>

      {results.length === 0 ? (
        <div className="temple-card rounded-3xl p-8 text-center">
          <p className="text-sm font-semibold text-white">No sacred sites match your filters.</p>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Try a broader keyword or reset entity type / status filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {results.map((s) => {
            const related = getRelatedCircuitsForSite(s.id);
            return (
              <div
                key={s.id}
                className="temple-card rounded-2xl p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-white/10 border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-white/90">
                      {getEntityTypeLabel(s.resolvedEntityType)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                        s.resolvedEditorialStatus === "disputed"
                          ? "bg-amber-500/15 border-amber-400/40 text-amber-200"
                          : s.resolvedEditorialStatus === "reviewed"
                          ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200"
                          : "bg-white/5 border-white/15 text-white/65"
                      }`}
                    >
                      {getEditorialStatusLabel(s.resolvedEditorialStatus)}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm text-white leading-snug">{s.name}</h3>
                  <p className="text-xs flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                    <MapPin className="w-3 h-3 shrink-0" style={{ color: "var(--accent-3)" }} />
                    <span className="truncate">{s.location}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {related.slice(0, 3).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => onOpenGroup(g.id)}
                        className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white transition cursor-pointer"
                      >
                        {g.title}
                      </button>
                    ))}
                    {related.length > 3 && (
                      <span className="text-[10px] text-white/60 self-center">
                        +{related.length - 3} more
                      </span>
                    )}
                  </div>
                  <a
                    href={s.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 hover:underline"
                    style={{ color: "var(--accent-2)" }}
                  >
                    Maps <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
