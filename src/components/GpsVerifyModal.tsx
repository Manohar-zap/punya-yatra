"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CloudOff,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import type { SacredSite } from "@/types/pilgrimage";
import { formatDistance, haversineKm } from "@/lib/geo";
import { GPS_INTEGRITY_NOTE } from "@/lib/trust";
import {
  enqueuePendingCheckin,
  postCheckinWithTimeout,
} from "@/lib/checkinQueue";

const DIRECT_RADIUS_KM = 3;
const MAX_RADIUS_KM = 10;
const MAX_ACCURACY_M = 5000;

interface GpsVerifyModalProps {
  site: SacredSite;
  userId?: string;
  onVerified: (result: {
    siteId: string;
    visitedAt: string;
    distanceKm: number;
    directZone: boolean;
  }) => void;
  onQueuedOffline?: (site: SacredSite, distanceKm: number) => void;
  onLogUnverified?: (site: SacredSite, dateIso: string) => void;
  onClose: () => void;
}

type VerifyState =
  | { status: "locating" }
  | { status: "verifying"; distanceKm: number; accuracy: number | null }
  | { status: "success"; distanceKm: number; directZone: boolean }
  | { status: "queued_offline"; distanceKm: number; directZone: boolean; accuracy: number }
  | { status: "too_far"; distanceKm: number; accuracy: number | null; message: string }
  | { status: "error"; message: string };

export function GpsVerifyModal({
  site,
  userId,
  onVerified,
  onQueuedOffline,
  onLogUnverified,
  onClose,
}: GpsVerifyModalProps) {
  const [state, setState] = useState<VerifyState>({ status: "locating" });
  const todayStr = new Date().toISOString().slice(0, 10);
  const [pastDate, setPastDate] = useState<string>(todayStr);

  const runVerify = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState({
        status: "error",
        message:
          "Live GPS geolocation is not supported by this browser. Open Punya Yatra on your phone at the shrine to verify.",
      });
      return;
    }

    setState({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const accuracy = pos.coords.accuracy;

        if (
          typeof accuracy !== "number" ||
          !Number.isFinite(accuracy) ||
          accuracy <= 0
        ) {
          setState({
            status: "error",
            message:
              "Your device did not return a valid GPS accuracy reading. Move outdoors and retry, or record this visit as Silver.",
          });
          return;
        }

        if (accuracy > MAX_ACCURACY_M) {
          setState({
            status: "error",
            message: `GPS signal accuracy (±${Math.round(accuracy)} m) is too coarse right now (max ${MAX_ACCURACY_M} m). Step outdoors and retry, or log a Silver past visit.`,
          });
          return;
        }

        const estDist = haversineKm(lat, lng, site.lat, site.lng);

        if (estDist > MAX_RADIUS_KM) {
          setState({
            status: "too_far",
            distanceKm: estDist,
            accuracy,
            message: `You are ${formatDistance(estDist)} away from ${site.name}. Location-based check-in requires being within ${MAX_RADIUS_KM} km.`,
          });
          return;
        }

        setState({ status: "verifying", distanceKm: estDist, accuracy });

        const directZone = estDist <= DIRECT_RADIUS_KM;
        const result = await postCheckinWithTimeout(
          {
            siteId: site.id,
            lat,
            lng,
            accuracy,
          },
          12_000
        );

        if (result.kind === "already_verified") {
          setState({
            status: "success",
            distanceKm: result.data?.distanceKm ?? estDist,
            directZone: Boolean(result.data?.directZone ?? directZone),
          });
          onVerified({
            siteId: site.id,
            visitedAt: result.data?.visitedAt ?? new Date().toISOString(),
            distanceKm: result.data?.distanceKm ?? estDist,
            directZone: Boolean(result.data?.directZone ?? directZone),
          });
          return;
        }

        if (result.kind === "ok") {
          setState({
            status: "success",
            distanceKm: result.data?.distanceKm ?? estDist,
            directZone: Boolean(result.data?.directZone ?? directZone),
          });
          onVerified({
            siteId: site.id,
            visitedAt: result.data?.visitedAt ?? new Date().toISOString(),
            distanceKm: result.data?.distanceKm ?? estDist,
            directZone: Boolean(result.data?.directZone ?? directZone),
          });
          return;
        }

        if (result.kind === "retryable_network") {
          if (userId) {
            const queued = enqueuePendingCheckin(userId, {
              siteId: site.id,
              siteName: site.name,
              lat,
              lng,
              accuracy,
              distanceKm: estDist,
              directZone,
              capturedAt: new Date().toISOString(),
            });
            if (queued.ok) {
              setState({
                status: "queued_offline",
                distanceKm: estDist,
                directZone,
                accuracy,
              });
              onQueuedOffline?.(site, estDist);
              return;
            }
          }
          setState({
            status: "error",
            message:
              "Slow or unavailable internet connection while verifying with the server. Please retry once you have signal.",
          });
          return;
        }

        if (
          result.status === 403 &&
          typeof result.data?.distanceKm === "number"
        ) {
          setState({
            status: "too_far",
            distanceKm: result.data.distanceKm,
            accuracy,
            message:
              result.data.error ||
              `You must be within ${MAX_RADIUS_KM} km of ${site.name} for a location-based check-in.`,
          });
        } else {
          setState({
            status: "error",
            message:
              result.data?.error ||
              "Unable to verify location on the server right now.",
          });
        }
      },
      (err) => {
        const msg =
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Enable GPS access for this site in your browser settings to verify your visit."
            : err.code === err.TIMEOUT
            ? "GPS request timed out. Step outdoors for a stronger signal and try again."
            : "Could not obtain your live GPS position. Please try again.";
        setState({ status: "error", message: msg });
      },
      {
        enableHighAccuracy: true,
        timeout: 25000,
        maximumAge: 0, // always force a fresh live GPS reading — no cached coordinates
      }
    );
  }, [site, userId, onVerified, onQueuedOffline]);

  useEffect(() => {
    runVerify();
  }, [runVerify]);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overscroll-contain"
      onClick={onClose}
    >
      <div
        className="temple-card relative w-full max-w-md rounded-3xl p-5 sm:p-6 text-center max-h-[92dvh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close GPS verification"
          className="absolute right-4 top-4 z-30 rounded-full bg-black/45 border border-white/15 p-2 text-white/85 hover:text-white hover:bg-white/20 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4 pr-6 pl-6">
          <p className="text-[11px] uppercase tracking-[0.2em] font-bold" style={{ color: "var(--accent-2)" }}>
            Live Location Verification
          </p>
          <h2 className="font-display text-2xl text-gold-gradient mt-1 leading-tight">
            {site.name}
          </h2>
          <p className="text-xs mt-1 flex items-center justify-center gap-1" style={{ color: "var(--text-muted)" }}>
            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--accent-3)" }} />
            <span>{site.location}</span>
          </p>
        </div>

        {/* Status Display */}
        <div className="rounded-2xl bg-black/40 border border-white/15 p-5 mb-5">
          {state.status === "locating" && (
            <div className="space-y-3">
              <Loader2 className="w-10 h-10 mx-auto animate-spin" style={{ color: "var(--accent-2)" }} />
              <p className="text-sm font-semibold text-white">
                Checking your live GPS location…
              </p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Please allow location access. Check-in requires being within{" "}
                <strong className="text-white">{MAX_RADIUS_KM} km</strong> ({DIRECT_RADIUS_KM} km direct shrine zone).
              </p>
            </div>
          )}

          {state.status === "verifying" && (
            <div className="space-y-3">
              <LocateFixed className="w-10 h-10 mx-auto animate-pulse text-emerald-300" />
              <p className="text-sm font-semibold text-white">
                You are {formatDistance(state.distanceKm)} away — confirming with server…
              </p>
            </div>
          )}

          {state.status === "success" && (
            <div className="space-y-3">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-400" />
              <p className="font-display text-2xl text-emerald-300">
                Location Check Recorded!
              </p>
              <p className="text-xs text-white/85">
                Device location confirmed at{" "}
                <strong>{formatDistance(state.distanceKm)}</strong> from{" "}
                {site.name}
                {state.directZone ? " • Direct Zone (≤3 km)" : " • Within 10 km radius"}.
              </p>
              <p className="text-[10px] leading-relaxed text-white/60">
                {GPS_INTEGRITY_NOTE}
              </p>
            </div>
          )}

          {state.status === "queued_offline" && (
            <div className="space-y-3">
              <CloudOff className="w-12 h-12 mx-auto text-amber-300" />
              <p className="font-display text-2xl text-amber-200">
                Saved Offline · Pending Verification
              </p>
              <p className="text-xs text-white/90 leading-relaxed">
                Your live GPS fix at{" "}
                <strong>{formatDistance(state.distanceKm)}</strong> (±{Math.round(state.accuracy)} m)
                from {site.name} is saved safely on this device because internet is slow or offline.
              </p>
              <p className="text-[11px] leading-relaxed rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-amber-100/90">
                When signal returns, Punya Yatra will automatically submit this fix to the server to confirm your <strong>Gold</strong> check-in — and immediately delete the saved coordinates from your device.
              </p>
              <p className="text-[10px] leading-relaxed text-white/60">
                {GPS_INTEGRITY_NOTE}
              </p>
            </div>
          )}

          {state.status === "too_far" && (
            <div className="space-y-3">
              <ShieldAlert className="w-12 h-12 mx-auto text-amber-400" />
              <p className="text-base font-bold text-amber-200">
                {formatDistance(state.distanceKm)} away — Outside {MAX_RADIUS_KM} km radius
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {state.message}
              </p>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/35 px-3 py-1 text-[11px] font-semibold text-amber-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                Live device-location check required
              </div>
              <p className="text-[10px] leading-relaxed text-white/60">
                {GPS_INTEGRITY_NOTE}
              </p>
            </div>
          )}

          {state.status === "error" && (
            <div className="space-y-3">
              <ShieldAlert className="w-10 h-10 mx-auto text-rose-400" />
              <p className="text-sm font-semibold text-rose-200">
                Could not verify location
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {state.message}
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
          {state.status === "success" || state.status === "queued_offline" ? (
            <button
              type="button"
              onClick={onClose}
              className="theme-btn w-full rounded-xl py-3 text-sm font-bold hover:brightness-110 transition cursor-pointer"
            >
              Done
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={runVerify}
                disabled={state.status === "locating" || state.status === "verifying"}
                className="theme-btn flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-bold hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Re-check GPS
              </button>
              <a
                href={site.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-3 text-sm font-semibold text-white transition"
              >
                Directions <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}
        </div>

        {/* Silver Tier Option: ONLY appears after live GPS check fails or user is outside 10 km */}
        {(state.status === "too_far" || state.status === "error") && onLogUnverified && (
          <div className="mt-5 pt-4 border-t border-white/10 text-left">
            <div className="rounded-2xl bg-slate-200/5 border border-slate-300/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                  <span>◇</span> Log Past Visit (Silver Seal)
                </p>
                <span className="text-[10px] uppercase tracking-wider text-slate-300/80">
                  Editable Date
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300/85">
                Already visited earlier? Save it honestly as a <strong>Silver</strong> entry with your real visit date.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <label className="relative flex-1 flex items-center">
                  <Calendar className="w-3.5 h-3.5 text-slate-300 absolute left-3 pointer-events-none" />
                  <input
                    type="date"
                    value={pastDate}
                    min="2000-01-01"
                    max={todayStr}
                    onChange={(e) => setPastDate(e.target.value || todayStr)}
                    aria-label="Visit date"
                    className="w-full rounded-xl bg-black/45 border border-slate-300/30 pl-8 pr-2.5 py-2 text-base sm:text-xs text-slate-100 focus:outline-none focus:border-slate-200"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onLogUnverified(site, `${pastDate}T12:00:00.000Z`)
                  }
                  className="shrink-0 rounded-xl bg-slate-200/15 hover:bg-slate-200/25 border border-slate-200/50 px-3.5 py-2 text-xs font-bold text-slate-100 transition cursor-pointer"
                >
                  Save Silver Visit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
