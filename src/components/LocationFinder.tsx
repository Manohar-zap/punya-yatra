"use client";

import { useState } from "react";
import { Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import { POPULAR_CITIES } from "@/lib/geo";
import type { UserLocation } from "@/types/pilgrimage";

interface LocationFinderProps {
  location: UserLocation | null;
  onSelectLocation: (loc: UserLocation | null) => void;
  compact?: boolean;
}

export function LocationFinder({
  location,
  onSelectLocation,
  compact = false,
}: LocationFinderProps) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [results, setResults] = useState<
    Array<{ label: string; lat: number; lng: number }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmLocation = (loc: UserLocation) => {
    onSelectLocation(loc);
    setResults([]);
    setQuery("");
    setError(null);
    setEditing(false);
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok || !data.results?.length) {
        setError("Location not found — try a city name like Varanasi, Pune, or Delhi.");
        setResults([]);
      } else {
        setResults(data.results);
      }
    } catch {
      setError("Could not search location right now. Please pick a popular city or use GPS.");
    } finally {
      setLoading(false);
    }
  };

  const handleGps = () => {
    if (!navigator.geolocation) {
      setError("GPS geolocation is not available in this browser.");
      return;
    }
    setGpsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handleConfirmLocation({
          label: `Current GPS (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: "gps",
        });
        setGpsLoading(false);
      },
      () => {
        setError("Location permission denied. Type any city or place instead!");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Once a location is confirmed, collapse into a compact bar so the page stays clean
  if (location && !editing) {
    return (
      <div className="temple-card rounded-full px-4 py-2.5 flex items-center justify-between gap-3 max-w-xl mx-auto">
        <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm">
          <MapPin className="w-4 h-4 shrink-0" style={{ color: "var(--accent-3)" }} />
          <span className="truncate font-semibold" style={{ color: "var(--accent-2)" }}>
            {location.label}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-full bg-white/10 hover:bg-white/20 border px-3 py-1 text-xs font-semibold text-white transition cursor-pointer"
            style={{ borderColor: "var(--border-color)" }}
          >
            Change
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectLocation(null);
              setEditing(false);
            }}
            aria-label="Clear location"
            title="Clear location"
            className="rounded-full bg-white/5 hover:bg-white/15 p-1.5 text-white/70 hover:text-white transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`temple-card rounded-3xl ${compact ? "p-4" : "p-5 sm:p-6"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4" style={{ color: "var(--accent-3)" }} />
          <span
            className="text-xs uppercase tracking-[0.18em] font-bold"
            style={{ color: "var(--accent-2)" }}
          >
            Set Your Location
          </span>
        </div>
        {location && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="text-xs text-[#F6D776] hover:text-white cursor-pointer"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectLocation(null);
                setEditing(false);
              }}
              className="text-xs flex items-center gap-1 text-[#D7C2A3] hover:text-[#FDF4DF] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter any city, town, or address (e.g., Bengaluru, Ujjain, Ayodhya)…"
            className="w-full rounded-2xl bg-black/40 border border-[#D4AF37]/35 pl-10 pr-4 py-3 text-base sm:text-sm text-[#FDF4DF] placeholder:text-[#D7C2A3]/50 focus:outline-none focus:border-[#F6D776]"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading || query.trim().length < 2}
            className="theme-btn flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Find"}
          </button>
          <button
            type="button"
            onClick={handleGps}
            disabled={gpsLoading}
            title="Use GPS location"
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-white/10 border px-4 py-3 text-sm font-semibold hover:bg-white/15 transition cursor-pointer"
            style={{ borderColor: "var(--border-color)", color: "var(--accent-2)" }}
          >
            {gpsLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">GPS</span>
          </button>
        </div>
      </form>

      {location && (
        <div className="mt-3 rounded-xl bg-[#FF9933]/10 border border-[#FF9933]/35 px-3.5 py-2 flex items-center gap-2 text-xs text-[#FDF4DF]">
          <MapPin className="w-3.5 h-3.5 text-[#FF9933] shrink-0" />
          <span className="truncate">
            Active location: <strong className="text-[#F6D776]">{location.label}</strong>
          </span>
        </div>
      )}

      {error && (
        <p className="mt-2.5 text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {results.length > 0 && (
        <div className="mt-3 rounded-2xl bg-black/55 border border-[#D4AF37]/25 divide-y divide-white/10 overflow-hidden">
          {results.map((r, i) => (
            <button
              key={i}
              onClick={() => {
                handleConfirmLocation({
                  label: r.label.split(",").slice(0, 3).join(","),
                  lat: r.lat,
                  lng: r.lng,
                  source: "search",
                });
              }}
              className="w-full text-left px-4 py-2.5 text-xs sm:text-sm text-[#FDF4DF] hover:bg-[#D4AF37]/15 transition flex items-start gap-2 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-[#F6D776] shrink-0 mt-0.5" />
              <span className="line-clamp-1">{r.label}</span>
            </button>
          ))}
        </div>
      )}

      {!compact && (
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] uppercase tracking-wider text-[#D7C2A3]/70 mr-1">
            Quick cities:
          </span>
          {POPULAR_CITIES.slice(0, 8).map((city) => (
            <button
              key={city.label}
              onClick={() =>
                handleConfirmLocation({ ...city, source: "preset" })
              }
              className="rounded-full bg-white/5 hover:bg-[#D4AF37]/20 border border-white/10 hover:border-[#D4AF37]/45 px-2.5 py-1 text-[11px] text-[#FDF4DF] transition cursor-pointer"
            >
              {city.label.split(",")[0]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
