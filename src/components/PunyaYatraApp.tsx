"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudOff,
  Compass,
  Crown,
  ExternalLink,
  Flame,
  Loader2,
  Lock,
  Navigation,
  Palette,
  RefreshCw,
  Share2,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import {
  ALL_SITES,
  CIRCUIT_GROUPS,
  MAJOR_GROUPS,
  PILGRIMAGE_GROUPS,
} from "@/data/pilgrimages";
import { formatDistance, haversineKm } from "@/lib/geo";
import { loadState, saveState } from "@/lib/storage";
import { getTheme, type ThemeId } from "@/lib/themes";
import type {
  AppState,
  PilgrimageGroup,
  SacredSite,
  UserLocation,
} from "@/types/pilgrimage";
import { LotusDivider, MandalaBg } from "@/components/MandalaBg";
import { LocationFinder } from "@/components/LocationFinder";
import { GroupDetailModal } from "@/components/GroupDetailModal";
import { BadgeShareModal } from "@/components/BadgeShareModal";
import { AuthModal } from "@/components/AuthModal";
import { DeitySelectorScreen } from "@/components/DeitySelectorScreen";
import { GpsVerifyModal } from "@/components/GpsVerifyModal";
import { BrandLogo } from "@/components/BrandLogo";
import { DiscoveryView } from "@/components/DiscoveryView";
import { ProgressDashboard } from "@/components/ProgressDashboard";
import { FestivalCalendarView } from "@/components/FestivalCalendarView";
import { OfflineYatraView } from "@/components/OfflineYatraView";
import { countUniqueCanonicalVisited } from "@/lib/catalog";
import { registerServiceWorker } from "@/lib/offlineYatra";
import {
  loadPendingCheckins,
  removePendingCheckin,
  syncPendingCheckins,
  type PendingCheckin,
} from "@/lib/checkinQueue";
import type { LeaderboardEntry } from "@/lib/leaderboard";

type ActiveTab =
  | "lists"
  | "discover"
  | "near"
  | "calendar"
  | "offline"
  | "badges"
  | "leaderboard";

export function PunyaYatraApp() {
  const { user, isSignedIn: clerkSignedIn } = useUser();
  const isSignedIn = Boolean(clerkSignedIn && user);
  // Use immutable opaque user ID (never store email PII in localStorage key names)
  const userKey = isSignedIn ? user?.id : undefined;
  const userName = user?.fullName || user?.firstName || "";

  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<AppState>({
    visits: {},
    customSites: [],
    pilgrimName: "",
  });
  const [showPathSelector, setShowPathSelector] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("lists");
  const [deityFilter, setDeityFilter] = useState<ThemeId>("all");
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupShowAllLocations, setGroupShowAllLocations] = useState(false);
  const [badgeGroup, setBadgeGroup] = useState<PilgrimageGroup | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [verifySite, setVerifySite] = useState<SacredSite | null>(null);
  const [nearFilter, setNearFilter] = useState<"all" | "major">("major");
  const [toast, setToast] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "synced" | "error">("idle");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardTotal, setLeaderboardTotal] = useState(0);
  const [leaderboardPage, setLeaderboardPage] = useState(1);
  const [leaderboardTotalPages, setLeaderboardTotalPages] = useState(1);
  const [leaderboardScopeNote, setLeaderboardScopeNote] = useState<string>("");
  const [leaderboardMyEntry, setLeaderboardMyEntry] = useState<LeaderboardEntry | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [pendingCheckins, setPendingCheckins] = useState<PendingCheckin[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const cloudReadyRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedJsonRef = useRef<string>("");

  const fetchLeaderboard = useCallback(async (pageNum = 1) => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    try {
      const res = await fetch(
        `/api/leaderboard?page=${Math.max(1, pageNum)}&pageSize=25`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("leaderboard-failed");
      const data = (await res.json()) as {
        leaderboard?: LeaderboardEntry[];
        totalPilgrims?: number;
        page?: number;
        totalPages?: number;
        scopeNote?: string;
        currentUserEntry?: LeaderboardEntry | null;
      };
      setLeaderboard(Array.isArray(data.leaderboard) ? data.leaderboard : []);
      setLeaderboardTotal(
        typeof data.totalPilgrims === "number" ? data.totalPilgrims : 0
      );
      setLeaderboardPage(typeof data.page === "number" ? data.page : pageNum);
      setLeaderboardTotalPages(
        typeof data.totalPages === "number" ? Math.max(1, data.totalPages) : 1
      );
      setLeaderboardScopeNote(
        typeof data.scopeNote === "string" ? data.scopeNote : ""
      );
      setLeaderboardMyEntry(data.currentUserEntry ?? null);
    } catch {
      setLeaderboardError("Could not load the leaderboard right now. Please try again.");
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "leaderboard") {
      fetchLeaderboard(leaderboardPage);
    }
  }, [activeTab, leaderboardPage, fetchLeaderboard]);

  const activeTheme = useMemo(() => getTheme(deityFilter), [deityFilter]);
  // Guests are strictly view-only: never show or mutate progress while signed out
  const activeVisits = useMemo(
    () => (isSignedIn ? state.visits : {}),
    [isSignedIn, state.visits]
  );

  const requireAuth = (reason?: string) => {
    setAuthReason(
      reason ??
        "Sign in with Google to save check-ins, track progress & earn shareable badges."
    );
    setAuthModalOpen(true);
  };

  // Hydrate local preferences immediately, then sync cloud progress when signed in
  useEffect(() => {
    const loaded = loadState(userKey);
    if (!loaded.pilgrimName && userName) {
      loaded.pilgrimName = userName;
    }
    setState(loaded);
    if (loaded.selectedTheme) {
      setDeityFilter(loaded.selectedTheme);
      setShowPathSelector(false);
    }
    // Register lightweight read-only offline Service Worker (non-fatal if unsupported)
    registerServiceWorker();
    setHydrated(true);

    if (!isSignedIn || !userKey) {
      cloudReadyRef.current = false;
      setSyncStatus("idle");
      return;
    }

    let cancelled = false;
    const pullCloud = async () => {
      setSyncStatus("syncing");
      try {
        const res = await fetch("/api/progress", { cache: "no-store" });
        if (!res.ok) throw new Error("sync-failed");
        const cloud = (await res.json()) as {
          visits?: AppState["visits"];
          pilgrimName?: string;
          selectedTheme?: ThemeId;
          hideFromLeaderboard?: boolean;
        };
        if (cancelled) return;

        const cloudVisits = cloud.visits ?? {};
        // Cloud is authoritative for verified check-ins (prevents localStorage spoofing)
        const mergedName = cloud.pilgrimName || loaded.pilgrimName || userName || "";
        const mergedTheme = cloud.selectedTheme || loaded.selectedTheme;

        lastSavedJsonRef.current = JSON.stringify({
          visits: cloudVisits,
          pilgrimName: cloud.pilgrimName || "",
          selectedTheme: cloud.selectedTheme,
          hideFromLeaderboard: Boolean(cloud.hideFromLeaderboard),
        });

        setState((prev) => ({
          ...prev,
          visits: cloudVisits,
          pilgrimName: mergedName,
          selectedTheme: mergedTheme ?? prev.selectedTheme,
          hideFromLeaderboard: Boolean(cloud.hideFromLeaderboard),
        }));
        if (mergedTheme) {
          setDeityFilter(mergedTheme);
          setShowPathSelector(false);
        }

        cloudReadyRef.current = true;
        setSyncStatus("synced");
      } catch {
        if (!cancelled) {
          cloudReadyRef.current = true;
          setSyncStatus("error");
        }
      }
    };

    pullCloud();

    // Refresh cloud state whenever user switches back to this tab/device
    const onVisible = () => {
      if (document.visibilityState === "visible") pullCloud();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isSignedIn, userKey, userName]);

  // Persist local cache immediately + debounce cloud PUT /api/progress when signed in
  useEffect(() => {
    if (!hydrated) return;
    saveState(state, userKey);

    if (!isSignedIn || !cloudReadyRef.current) return;

    const payload = {
      visits: state.visits,
      pilgrimName: state.pilgrimName,
      selectedTheme: state.selectedTheme,
      hideFromLeaderboard: Boolean(state.hideFromLeaderboard),
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastSavedJsonRef.current) return;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSyncStatus("syncing");
    saveTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: serialized,
        });
        if (!res.ok) throw new Error("put-failed");
        lastSavedJsonRef.current = serialized;
        setSyncStatus("synced");
      } catch {
        setSyncStatus("error");
      }
    }, 350);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [state, hydrated, isSignedIn, userKey]);

  // Reset internal sub-view when switching or closing group modal
  useEffect(() => {
    if (!selectedGroupId) setGroupShowAllLocations(false);
  }, [selectedGroupId]);

  // Unified stack depth so browser Back / Android & iOS edge swipe-back
  // steps cleanly through open modals, sub-views, path selector, and tabs
  // instead of immediately exiting the site!
  const navDepth = useMemo(() => {
    let d = 0;
    if (activeTab !== "lists") d += 1;
    if (hydrated && showPathSelector && state.selectedTheme) d += 1;
    if (selectedGroupId) d += 1;
    if (selectedGroupId && groupShowAllLocations) d += 1;
    if (badgeGroup) d += 1;
    if (authModalOpen) d += 1;
    if (verifySite) d += 1;
    return d;
  }, [
    activeTab,
    hydrated,
    showPathSelector,
    state.selectedTheme,
    selectedGroupId,
    groupShowAllLocations,
    badgeGroup,
    authModalOpen,
    verifySite,
  ]);

  const closeTopLayer = useCallback(() => {
    if (verifySite) {
      setVerifySite(null);
    } else if (authModalOpen) {
      setAuthModalOpen(false);
      setAuthReason(null);
    } else if (badgeGroup) {
      setBadgeGroup(null);
    } else if (selectedGroupId && groupShowAllLocations) {
      setGroupShowAllLocations(false);
    } else if (selectedGroupId) {
      setSelectedGroupId(null);
    } else if (showPathSelector && state.selectedTheme) {
      setShowPathSelector(false);
    } else if (activeTab === "near") {
      setActiveTab("lists");
    } else if (activeTab !== "lists") {
      setActiveTab("lists");
      setShowPathSelector(true);
    }
  }, [
    verifySite,
    authModalOpen,
    badgeGroup,
    selectedGroupId,
    groupShowAllLocations,
    showPathSelector,
    state.selectedTheme,
    activeTab,
  ]);

  const closeTopLayerRef = useRef(closeTopLayer);
  closeTopLayerRef.current = closeTopLayer;
  const historyDepthRef = useRef(0);
  const fromPopStateRef = useRef(false);
  const ignorePopCountRef = useRef(0);

  // Sync UI stack depth with browser history entries
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (fromPopStateRef.current) {
      fromPopStateRef.current = false;
      return;
    }

    const current = historyDepthRef.current;
    if (navDepth > current) {
      for (let i = current; i < navDepth; i++) {
        window.history.pushState({ __pyOverlay: i + 1 }, "");
      }
      historyDepthRef.current = navDepth;
    } else if (navDepth < current) {
      const diff = current - navDepth;
      historyDepthRef.current = navDepth;
      ignorePopCountRef.current += 1;
      window.history.go(-diff);
    }
  }, [navDepth]);

  // Intercept mobile swipe-back / browser Back button
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        return;
      }
      if (historyDepthRef.current > 0) {
        historyDepthRef.current -= 1;
        fromPopStateRef.current = true;
        closeTopLayerRef.current();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Close top modal/sub-view cleanly with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (
        verifySite ||
        authModalOpen ||
        badgeGroup ||
        selectedGroupId ||
        (showPathSelector && state.selectedTheme)
      ) {
        closeTopLayer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    verifySite,
    authModalOpen,
    badgeGroup,
    selectedGroupId,
    showPathSelector,
    state.selectedTheme,
    closeTopLayer,
  ]);

  // Apply dynamic deity theme to <html> root so the entire site transforms
  useEffect(() => {
    document.documentElement.dataset.theme = deityFilter;
  }, [deityFilter]);

  // Lock background page scroll whenever any modal or fullscreen selector is open
  const anyModalOpen = Boolean(
    selectedGroupId ||
      badgeGroup ||
      authModalOpen ||
      verifySite ||
      (hydrated && showPathSelector)
  );
  useEffect(() => {
    if (!anyModalOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    const prevPaddingRight = document.body.style.paddingRight;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [anyModalOpen]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const handleSelectDeityTheme = (id: ThemeId, fromStart = false) => {
    setDeityFilter(id);
    setState((prev) => ({ ...prev, selectedTheme: id }));
    if (fromStart) {
      setShowPathSelector(false);
      setActiveTab("lists");
    }
    const t = getTheme(id);
    showToast(`${t.sanskrit} · ${t.label} theme activated`);
  };

  const handleRetrySync = async () => {
    if (!isSignedIn) return;
    setSyncStatus("syncing");
    try {
      const payload = {
        visits: state.visits,
        pilgrimName: state.pilgrimName,
        selectedTheme: state.selectedTheme,
      };
      const serialized = JSON.stringify(payload);
      const res = await fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: serialized,
      });
      if (!res.ok) throw new Error("retry-failed");
      lastSavedJsonRef.current = serialized;
      setSyncStatus("synced");
      showToast("Progress synced to cloud!");
    } catch {
      setSyncStatus("error");
      showToast("Could not sync right now. Will retry automatically.");
    }
  };

  const handleToggleVisit = async (site: SacredSite) => {
    if (!isSignedIn) {
      requireAuth(
        "Google Sign-In is required to verify live location and track your pilgrimage progress."
      );
      return;
    }

    const existingVisit = state.visits[site.id];
    if (!existingVisit) {
      // Open GPS Verification modal (with honest Silver past-visit option inside)
      setVerifySite(site);
      return;
    }

    // Confirm before removing a visit
    const confirmed = window.confirm(
      existingVisit.verifiedByGps
        ? `Remove Gold GPS-verified check-in for ${site.name}? You will need to be within 10 km again to re-verify.`
        : `Remove Silver (self-logged) visit for ${site.name}?`
    );
    if (!confirmed) return;

    setSyncStatus("syncing");
    try {
      const res = await fetch(
        `/api/checkin?siteId=${encodeURIComponent(site.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("delete-failed");
      setState((prev) => {
        const nextVisits = { ...prev.visits };
        delete nextVisits[site.id];
        lastSavedJsonRef.current = JSON.stringify({
          visits: nextVisits,
          pilgrimName: prev.pilgrimName,
          selectedTheme: prev.selectedTheme,
        });
        return { ...prev, visits: nextVisits };
      });
      setSyncStatus("synced");
      showToast(`Removed check-in for ${site.name}`);
    } catch {
      setSyncStatus("error");
      showToast("Could not remove check-in right now.");
    }
  };

  const handleLogUnverifiedVisit = (site: SacredSite, dateIso: string) => {
    if (!isSignedIn) {
      requireAuth("Sign in with Google to save Silver visits.");
      return;
    }
    setState((prev) => {
      // Never downgrade an existing Gold GPS-verified visit
      if (prev.visits[site.id]?.verifiedByGps) return prev;
      const nextVisits = {
        ...prev.visits,
        [site.id]: {
          ...(prev.visits[site.id] ?? {}),
          visitedAt: dateIso,
          verifiedByGps: false,
        },
      };
      return { ...prev, visits: nextVisits };
    });
    setVerifySite(null);
    showToast(`Logged ${site.name} as Silver (unverified) visit`);
  };

  const handleUpdateVisitDate = (siteId: string, dateIso: string) => {
    if (!isSignedIn) {
      requireAuth("Sign in with Google to edit Silver visit dates.");
      return;
    }
    setState((prev) => {
      const existing = prev.visits[siteId];
      // Strictly lock Gold GPS-verified dates
      if (!existing || existing.verifiedByGps) return prev;
      return {
        ...prev,
        visits: {
          ...prev.visits,
          [siteId]: {
            ...existing,
            visitedAt: dateIso,
            verifiedByGps: false,
          },
        },
      };
    });
  };

  const handleGpsVerified = useCallback((result: {
    siteId: string;
    visitedAt: string;
    distanceKm: number;
    directZone: boolean;
  }) => {
    setState((prev) => {
      const nextVisits = {
        ...prev.visits,
        [result.siteId]: {
          ...(prev.visits[result.siteId] ?? {}),
          visitedAt: result.visitedAt,
          verifiedByGps: true,
        },
      };

      lastSavedJsonRef.current = JSON.stringify({
        visits: nextVisits,
        pilgrimName: prev.pilgrimName,
        selectedTheme: prev.selectedTheme,
      });

      const newlyCompleted = PILGRIMAGE_GROUPS.find((g) => {
        if (!g.sites.some((s) => s.id === result.siteId)) return false;
        const prevCount = g.sites.filter((s) => Boolean(prev.visits[s.id])).length;
        const nextCount = g.sites.filter((s) => Boolean(nextVisits[s.id])).length;
        return prevCount < g.sites.length && nextCount === g.sites.length;
      });

      if (newlyCompleted) {
        setTimeout(() => {
          setVerifySite(null);
          setBadgeGroup(newlyCompleted);
          showToast(`Badge Unlocked: ${newlyCompleted.badgeTitle}!`);
        }, 700);
      } else {
        showToast(
          result.directZone
            ? "Verified inside temple zone (≤3 km)!"
            : "Verified within 10 km radius!"
        );
      }

      setSyncStatus("synced");
      return { ...prev, visits: nextVisits };
    });
    if (activeTab === "leaderboard" || leaderboard.length > 0) {
      fetchLeaderboard(leaderboardPage);
    }
  }, [activeTab, fetchLeaderboard, leaderboard.length, leaderboardPage]);

  const runQueueSync = useCallback(
    async (manual = false) => {
      if (!isSignedIn || !userKey || syncingQueue) return;
      const current = loadPendingCheckins(userKey);
      if (current.length === 0) {
        setPendingCheckins([]);
        return;
      }
      setSyncingQueue(true);
      try {
        const outcome = await syncPendingCheckins(userKey);
        setPendingCheckins([...outcome.stillPending, ...outcome.failed]);
        if (outcome.verified.length > 0) {
          for (const v of outcome.verified) {
            handleGpsVerified(v);
          }
          showToast(
            `Synced ${outcome.verified.length} offline GPS check-in${
              outcome.verified.length === 1 ? "" : "s"
            } as Gold verified!`
          );
        } else if (manual && outcome.stillPending.length > 0) {
          showToast("Still waiting for a stable connection to verify queued check-ins.");
        } else if (manual && outcome.failed.length > 0) {
          showToast("Some queued check-ins could not be verified by the server.");
        }
      } finally {
        setSyncingQueue(false);
      }
    },
    [isSignedIn, userKey, syncingQueue, handleGpsVerified]
  );

  // Load & auto-sync any offline-queued GPS check-ins when signed in or back online
  useEffect(() => {
    if (!hydrated || !isSignedIn || !userKey) {
      setPendingCheckins([]);
      return;
    }
    setPendingCheckins(loadPendingCheckins(userKey));
    if (typeof navigator !== "undefined" && navigator.onLine) {
      void runQueueSync(false);
    }
    const handleOnline = () => {
      void runQueueSync(false);
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
    // Intentionally scoped to identity/hydration changes & online events
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isSignedIn, userKey]);

  const handleUpdateNote = (siteId: string, note: string) => {
    if (!isSignedIn) {
      requireAuth("Sign in with Google to save personal darshan reflections.");
      return;
    }
    setState((prev) => {
      const existing = prev.visits[siteId];
      if (!existing) return prev;
      return {
        ...prev,
        visits: {
          ...prev.visits,
          [siteId]: { ...existing, note },
        },
      };
    });
  };

  const handleSelectLocation = (loc: UserLocation | null) => {
    setState((prev) => ({
      ...prev,
      lastLocation: loc ?? undefined,
    }));
    if (loc) {
      showToast(`Showing distances from ${loc.label}`);
    }
  };

  const majorStats = useMemo(() => {
    const totalMajorSites = MAJOR_GROUPS.reduce((acc, g) => acc + g.sites.length, 0);
    const doneMajorSites = MAJOR_GROUPS.reduce(
      (acc, g) => acc + g.sites.filter((s) => Boolean(activeVisits[s.id])).length,
      0
    );
    return { totalMajorSites, doneMajorSites };
  }, [activeVisits]);

  const unlockedBadgesCount = useMemo(
    () =>
      PILGRIMAGE_GROUPS.filter((g) =>
        g.sites.every((s) => Boolean(activeVisits[s.id]?.verifiedByGps))
      ).length,
    [activeVisits]
  );

  const silverBadgesCount = useMemo(
    () =>
      PILGRIMAGE_GROUPS.filter(
        (g) =>
          g.sites.every((s) => Boolean(activeVisits[s.id])) &&
          !g.sites.every((s) => Boolean(activeVisits[s.id]?.verifiedByGps))
      ).length,
    [activeVisits]
  );

  const filteredMajorGroups = useMemo(
    () =>
      deityFilter === "all"
        ? MAJOR_GROUPS
        : MAJOR_GROUPS.filter((g) => g.deities.includes(deityFilter)),
    [deityFilter]
  );

  const filteredCircuitGroups = useMemo(
    () =>
      deityFilter === "all"
        ? CIRCUIT_GROUPS
        : CIRCUIT_GROUPS.filter((g) => g.deities.includes(deityFilter)),
    [deityFilter]
  );

  // Unified priority-ordered list: Classic 7 Major lists -> 9 Major Deity Yatras -> remaining circuits
  const FEATURED_CIRCUIT_IDS = useMemo(
    () => [
      "brahma-yatras",
      "ramayana-circuit",
      "krishna-circuit",
      "hanuman-shrines",
      "nava-narasimha",
      "pancha-ayyappa",
      "datta-peethas",
      "ashta-bhairava",
      "sapta-sindhu",
      "pancha-kshetras-odisha",
    ],
    []
  );
  const prioritizedGroups = useMemo(() => {
    const featuredRank = (id: string) => {
      const idx = FEATURED_CIRCUIT_IDS.indexOf(id);
      return idx === -1 ? 999 : idx;
    };
    const combined = [...filteredMajorGroups, ...filteredCircuitGroups];
    if (deityFilter === "all") {
      const majorIds = new Set(MAJOR_GROUPS.map((g) => g.id));
      return combined.sort((a, b) => {
        const aMajor = majorIds.has(a.id) ? 0 : 1;
        const bMajor = majorIds.has(b.id) ? 0 : 1;
        if (aMajor !== bMajor) return aMajor - bMajor;
        return featuredRank(a.id) - featuredRank(b.id);
      });
    }

    // When filtering by a specific deity:
    // 1. ALL 100% pure-match lists stand at the TOP (never buried behind 1-matching shared lists!)
    // 2. Partial-match shared lists (e.g., Char Dham "1 matching") appear BELOW sorted by match ratio desc
    const majorIds = new Set(MAJOR_GROUPS.map((g) => g.id));
    return combined.sort((a, b) => {
      const aMatch = a.sites.filter((s) => s.deityCategory === deityFilter).length;
      const bMatch = b.sites.filter((s) => s.deityCategory === deityFilter).length;
      const aPure = aMatch === a.sites.length && a.sites.length > 0 ? 0 : 1;
      const bPure = bMatch === b.sites.length && b.sites.length > 0 ? 0 : 1;
      if (aPure !== bPure) return aPure - bPure;
      if (aPure === 1) {
        // Among partial matches, show higher match ratio & count first
        const aRatio = a.sites.length ? aMatch / a.sites.length : 0;
        const bRatio = b.sites.length ? bMatch / b.sites.length : 0;
        if (bRatio !== aRatio) return bRatio - aRatio;
        if (bMatch !== aMatch) return bMatch - aMatch;
      }
      const aMajor = majorIds.has(a.id) ? 0 : 1;
      const bMajor = majorIds.has(b.id) ? 0 : 1;
      if (aMajor !== bMajor) return aMajor - bMajor;
      return featuredRank(a.id) - featuredRank(b.id);
    });
  }, [filteredMajorGroups, filteredCircuitGroups, FEATURED_CIRCUIT_IDS, deityFilter]);

  const filteredBadgeGroups = useMemo(
    () =>
      deityFilter === "all"
        ? PILGRIMAGE_GROUPS
        : PILGRIMAGE_GROUPS.filter((g) => g.deities.includes(deityFilter)),
    [deityFilter]
  );

  const selectedGroup = useMemo(
    () => PILGRIMAGE_GROUPS.find((g) => g.id === selectedGroupId) ?? null,
    [selectedGroupId]
  );

  const nearbySites = useMemo(() => {
    const loc = state.lastLocation;
    if (!loc) return [];
    const majorIds = new Set(MAJOR_GROUPS.map((g) => g.id));
    return ALL_SITES.filter((s) => {
      if (nearFilter === "major" && !majorIds.has(s.groupId)) return false;
      if (deityFilter !== "all" && s.deityCategory !== deityFilter) return false;
      return true;
    })
      .map((s) => ({
        ...s,
        distance: haversineKm(loc.lat, loc.lng, s.lat, s.lng),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 35);
  }, [state.lastLocation, nearFilter, deityFilter]);

  const getCompletionDate = (group: PilgrimageGroup): string | undefined => {
    const dates = group.sites
      .map((s) =>
        activeVisits[s.id]?.verifiedByGps
          ? activeVisits[s.id]?.visitedAt
          : undefined
      )
      .filter(Boolean) as string[];
    if (dates.length < group.sites.length) return undefined;
    dates.sort();
    return new Date(dates[dates.length - 1]).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const getSilverCompletionDate = (group: PilgrimageGroup): string | undefined => {
    const dates = group.sites
      .map((s) => activeVisits[s.id]?.visitedAt)
      .filter(Boolean) as string[];
    if (dates.length < group.sites.length) return undefined;
    dates.sort();
    return new Date(dates[dates.length - 1]).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const renderGroupCard = (group: PilgrimageGroup) => {
    const done = group.sites.filter((s) => Boolean(activeVisits[s.id])).length;
    const verifiedDone = group.sites.filter((s) =>
      Boolean(activeVisits[s.id]?.verifiedByGps)
    ).length;
    const total = group.sites.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const isGoldUnlocked = verifiedDone >= total && total > 0;
    const isUnlocked = done >= total && total > 0;
    const matchingDeitySites =
      deityFilter === "all"
        ? null
        : group.sites.filter((s) => s.deityCategory === deityFilter).length;

    let nearest: { name: string; km: number } | null = null;
    if (state.lastLocation) {
      let best = Infinity;
      let bestName = "";
      const pool =
        deityFilter === "all"
          ? group.sites
          : group.sites.filter((s) => s.deityCategory === deityFilter);
      for (const s of pool.length ? pool : group.sites) {
        const d = haversineKm(
          state.lastLocation.lat,
          state.lastLocation.lng,
          s.lat,
          s.lng
        );
        if (d < best) {
          best = d;
          bestName = s.name;
        }
      }
      if (best < Infinity) nearest = { name: bestName, km: best };
    }

    return (
      <div
        key={group.id}
        className={`temple-card rounded-3xl flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 overflow-hidden group ${
          isUnlocked ? "ring-2" : ""
        }`}
        style={isUnlocked ? { borderColor: "var(--accent-2)" } : undefined}
      >
        {/* Iconic full-bleed 16:9 artwork header (exact match so zero faces crop) */}
        <div
          onClick={() => setSelectedGroupId(group.id)}
          className="relative aspect-[16/9] w-full overflow-hidden cursor-pointer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={group.image}
            alt={group.title}
            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, var(--bg-mid) 0%, rgba(0,0,0,0.4) 55%, transparent 100%)",
            }}
          />

          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            {isGoldUnlocked ? (
              <span className="inline-flex items-center gap-1 rounded-full gold-shimmer px-2.5 py-1 text-[10px] font-extrabold text-[#111] shadow-lg">
                <Sparkles className="w-3 h-3" /> GOLD
              </span>
            ) : isUnlocked && verifiedDone > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 border-2 border-[#D4AF37] px-2.5 py-1 text-[10px] font-extrabold text-[#0F172A] shadow-lg">
                ✦ GOLD • SILVER
              </span>
            ) : isUnlocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-[10px] font-extrabold text-[#0F172A] shadow-lg">
                ◇ SILVER
              </span>
            ) : (
              <span
                className="rounded-full bg-black/65 backdrop-blur-md border px-2.5 py-1 text-[11px] font-bold"
                style={{ borderColor: "var(--border-color)", color: "var(--accent-2)" }}
              >
                {done}/{total}
              </span>
            )}
          </div>

          {matchingDeitySites !== null && matchingDeitySites < total && (
            <div className="absolute top-3 left-3">
              <span
                className="rounded-full bg-black/65 backdrop-blur-md border px-2.5 py-1 text-[10px] font-semibold text-white"
                style={{ borderColor: "var(--border-hover)" }}
              >
                {matchingDeitySites} matching
              </span>
            </div>
          )}

          <div className="absolute bottom-3 left-4 right-4">
            <p className="font-sanskrit text-xs drop-shadow" style={{ color: "var(--accent-2)" }}>
              {group.sanskritTitle}
            </p>
            <h3 className="font-display text-2xl text-white leading-tight drop-shadow-md">
              {group.title}
            </h3>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
          <div>
            <p className="text-xs leading-relaxed line-clamp-2 mb-3" style={{ color: "var(--text-muted)" }}>
              {group.description}
            </p>

            {nearest && (
              <div
                className="mb-3 rounded-xl bg-black/35 border px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                style={{ borderColor: "var(--border-color)" }}
              >
                <span className="truncate flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
                  <Navigation className="w-3 h-3 shrink-0" style={{ color: "var(--accent-3)" }} />
                  Nearest: <strong className="text-white">{nearest.name}</strong>
                </span>
                <span className="font-bold shrink-0" style={{ color: "var(--accent-2)" }}>
                  {formatDistance(nearest.km)}
                </span>
              </div>
            )}

            <div className="mb-4">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span style={{ color: "var(--text-muted)" }}>
                  Badge: <span className="text-white font-medium">{group.badgeTitle}</span>
                </span>
                <span className="font-bold" style={{ color: "var(--accent-2)" }}>
                  {pct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/55 overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    background: "linear-gradient(90deg, var(--btn-from), var(--accent-2))",
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedGroupId(group.id)}
              className="theme-btn flex-1 flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold hover:brightness-110 transition cursor-pointer"
            >
              {done === 0 ? "Start Yatra" : isUnlocked ? "View Sites" : "Continue Yatra"}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setBadgeGroup(group)}
              title={
                isUnlocked
                  ? "Share Achievement Badge"
                  : done >= 1
                  ? "Share Journey Milestone"
                  : "Preview Achievement Badge"
              }
              className={`rounded-xl px-3 py-2.5 text-xs font-semibold border transition cursor-pointer flex items-center gap-1 ${
                isUnlocked || done >= 1
                  ? "bg-white/15 border-white/60 text-white hover:bg-white/25"
                  : "bg-white/5 border-white/15 text-white/75 hover:text-white hover:bg-white/10"
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <MandalaBg />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-xl focus:bg-black focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:border focus:border-white/40"
      >
        Skip to main content
      </a>

      {/* Full-screen Home Page: Menu Options & Sacred Path Selector */}
      {hydrated && showPathSelector && (
        <DeitySelectorScreen
          currentTheme={deityFilter}
          badgesCount={unlockedBadgesCount}
          onSelect={(id) => {
            setActiveTab("lists");
            handleSelectDeityTheme(id, true);
          }}
          onOpenMenu={(section) => {
            setActiveTab(section);
            setShowPathSelector(false);
          }}
          onClose={
            state.selectedTheme ? () => setShowPathSelector(false) : undefined
          }
        />
      )}

      {/* Top Navigation */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-xl transition-colors duration-500 pt-[env(safe-area-inset-top)]"
        style={{
          background: "var(--header-bg)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setShowPathSelector(true)}
            aria-label="Go to Home menu and paths"
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 text-left cursor-pointer hover:opacity-90 transition"
          >
            <BrandLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 animate-soft-glow" />
            <div className="min-w-0">
              <p className="font-display text-base sm:text-xl text-gold-gradient leading-none truncate">
                Punya Yatra
              </p>
              <p className="font-sanskrit text-[10px] sm:text-[11px] leading-tight truncate" style={{ color: "var(--text-muted)" }}>
                पुण्य यात्रा <span className="hidden sm:inline">· {activeTheme.label}</span>
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isSignedIn && syncStatus !== "idle" && (
              <button
                type="button"
                onClick={syncStatus === "error" ? handleRetrySync : undefined}
                title={
                  syncStatus === "synced"
                    ? "Progress synced to cloud across all devices"
                    : syncStatus === "syncing"
                    ? "Saving to cloud…"
                    : "Tap to retry cloud sync"
                }
                className={`hidden md:inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/15 px-2.5 py-1 text-[11px] font-medium ${
                  syncStatus === "error" ? "cursor-pointer hover:bg-white/15" : "cursor-default"
                }`}
                style={{
                  color:
                    syncStatus === "synced"
                      ? "#6EE7B7"
                      : syncStatus === "error"
                      ? "#FCA5A5"
                      : "var(--accent-2)",
                }}
              >
                {syncStatus === "syncing" ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : syncStatus === "error" ? (
                  <CloudOff className="w-3 h-3" />
                ) : (
                  <Cloud className="w-3 h-3" />
                )}
                {syncStatus === "synced"
                  ? "Synced"
                  : syncStatus === "syncing"
                  ? "Saving…"
                  : "Retry"}
              </button>
            )}

            <button
              onClick={() => setShowPathSelector(true)}
              aria-label="Change Path"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 border p-2 sm:px-3 sm:py-1.5 text-xs font-semibold text-white transition cursor-pointer shrink-0"
              style={{ borderColor: "var(--border-color)" }}
            >
              <Palette className="w-3.5 h-3.5" style={{ color: "var(--accent-2)" }} />
              <span className="hidden sm:inline">Change Path</span>
            </button>

            <button
              onClick={() => setActiveTab("badges")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/5 border px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
              style={{ borderColor: "var(--border-color)", color: "var(--accent-2)" }}
            >
              <Award className="w-3.5 h-3.5" />
              {unlockedBadgesCount} Badge{unlockedBadgesCount === 1 ? "" : "s"}
            </button>

            <button
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white/10 hover:bg-white/15 border px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer shrink-0"
              style={{ borderColor: "var(--border-color)" }}
            >
              {user?.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.imageUrl}
                  alt="Profile"
                  className="w-5 h-5 rounded-full shrink-0"
                />
              ) : (
                <User className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--accent-2)" }} />
              )}
              <span className="max-w-[78px] sm:max-w-[115px] truncate">
                {userName || state.pilgrimName || "Sign In"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="relative z-10 max-w-6xl mx-auto px-3.5 sm:px-6 pt-6 sm:pt-8 pb-[max(5rem,calc(4rem+env(safe-area-inset-bottom)))]">
        {/* Offline GPS Check-In Queue Banner (signed-in accounts only) */}
        {isSignedIn && pendingCheckins.length > 0 && (
          <div
            className="mb-5 max-w-3xl mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            role="status"
            aria-live="polite"
          >
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                <CloudOff className="w-4 h-4 shrink-0" />
                {pendingCheckins.length} offline GPS check-in
                {pendingCheckins.length === 1 ? "" : "s"} waiting to sync
              </p>
              <div className="flex flex-wrap gap-1.5">
                {pendingCheckins.map((p) => (
                  <span
                    key={p.siteId}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] border ${
                      p.status === "failed"
                        ? "bg-rose-500/20 border-rose-400/40 text-rose-200"
                        : "bg-black/40 border-amber-300/35 text-amber-100"
                    }`}
                    title={p.lastError || `Queued at ${p.capturedAt}`}
                  >
                    <span>
                      {p.siteName}
                      {p.status === "failed" ? " (needs review)" : ""}
                    </span>
                    <button
                      type="button"
                      aria-label={`Dismiss queued check-in for ${p.siteName}`}
                      onClick={() =>
                        setPendingCheckins(removePendingCheckin(userKey, p.siteId))
                      }
                      className="text-white/70 hover:text-white cursor-pointer ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-amber-100/75">
                Saved only on this device until verified by the server as Gold, then deleted automatically.
              </p>
            </div>
            <button
              type="button"
              disabled={syncingQueue}
              onClick={() => void runQueueSync(true)}
              className="theme-btn shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? "animate-spin" : ""}`} />
              {syncingQueue ? "Syncing…" : "Sync Now"}
            </button>
          </div>
        )}
        {/* Hero */}
        <section className="text-center max-w-3xl mx-auto mb-8">
          <div
            className="inline-flex items-center gap-2 rounded-full bg-black/30 border px-4 py-1.5 text-xs font-semibold mb-4"
            style={{ borderColor: "var(--border-color)", color: "var(--accent-2)" }}
          >
            <Flame className="w-3.5 h-3.5" style={{ color: "var(--accent-3)" }} />
            <span className="font-sanskrit">{activeTheme.mantra}</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl text-gold-gradient tracking-tight leading-[1.08] mb-3">
            {activeTheme.heroTitle}
          </h1>

          <p className="text-sm sm:text-base leading-relaxed max-w-2xl mx-auto" style={{ color: "var(--text-muted)" }}>
            {activeTheme.heroSubtitle} Enter <strong className="text-white">any location</strong> to find the nearest sacred sites and unlock{" "}
            <strong style={{ color: "var(--accent-2)" }}>Instagram-ready achievement badges</strong>.
          </p>

          <div className="mt-5 sm:mt-6 grid grid-cols-3 gap-2 sm:gap-4 max-w-xl mx-auto">
            <div className="temple-card rounded-2xl px-2 py-2.5 sm:px-3 sm:py-3">
              <p className="font-display text-lg sm:text-2xl leading-tight" style={{ color: "var(--accent-2)" }}>
                {majorStats.doneMajorSites}/{majorStats.totalMajorSites}
              </p>
              <p className="text-[10px] sm:text-xs uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
                Major Sites
              </p>
            </div>
            <div className="temple-card rounded-2xl px-2 py-2.5 sm:px-3 sm:py-3">
              <p className="font-display text-lg sm:text-2xl leading-tight" style={{ color: "var(--accent-3)" }}>
                {unlockedBadgesCount + silverBadgesCount}/{PILGRIMAGE_GROUPS.length}
              </p>
              <p className="text-[10px] sm:text-xs uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
                {silverBadgesCount > 0
                  ? `${unlockedBadgesCount}G · ${silverBadgesCount}S`
                  : "Badges Earned"}
              </p>
            </div>
            <div className="temple-card rounded-2xl px-2 py-2.5 sm:px-3 sm:py-3">
              <p className="font-display text-lg sm:text-2xl leading-tight text-emerald-300">
                {countUniqueCanonicalVisited(Object.keys(activeVisits)).totalUnique}
              </p>
              <p className="text-[10px] sm:text-xs uppercase tracking-wider truncate" style={{ color: "var(--text-muted)" }}>
                Unique Places
              </p>
            </div>
          </div>

          {!isSignedIn && (
            <div
              className="mt-5 max-w-xl mx-auto rounded-2xl bg-black/40 border px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-left"
              style={{ borderColor: "var(--border-color)" }}
            >
              <div className="flex items-center gap-2.5 text-xs" style={{ color: "var(--text-muted)" }}>
                <Lock className="w-4 h-4 shrink-0" style={{ color: "var(--accent-2)" }} />
                <span>
                  <strong className="text-white">Guest Mode (View Only):</strong> Browse all lists freely. Sign in with Google to save progress & earn badges.
                </span>
              </div>
              <button
                onClick={() => requireAuth()}
                className="theme-btn shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold hover:brightness-110 transition cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          )}
        </section>

        {/* Location Finder & Path-Only Tabs (lists / near) */}
        {(activeTab === "lists" || activeTab === "near") ? (
          <>
            <section className="max-w-3xl mx-auto mb-6">
              <LocationFinder
                location={state.lastLocation ?? null}
                onSelectLocation={handleSelectLocation}
              />
            </section>

            <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
              <button
                type="button"
                onClick={() => setActiveTab("lists")}
                className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  activeTab === "lists"
                    ? "theme-btn border-transparent shadow-lg"
                    : "bg-black/35 border-white/15 text-white hover:bg-white/10"
                }`}
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                {`All Lists (${prioritizedGroups.length})`}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("near")}
                className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  activeTab === "near"
                    ? "theme-btn border-transparent shadow-lg"
                    : "bg-black/35 border-white/15 text-white hover:bg-white/10"
                }`}
              >
                <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                Near Me
              </button>
            </div>
          </>
        ) : (
          <div className="flex justify-center mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab("lists");
                setShowPathSelector(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/45 hover:bg-white/15 border border-white/20 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
          </div>
        )}

        {/* Tab: Unified All Lists (sorted by highest priority from top) */}
        {activeTab === "lists" && (
          <section>
            <LotusDivider
              label={
                deityFilter === "all"
                  ? "Sacred Pilgrimage Lists · Ranked by Priority"
                  : `${activeTheme.label} — All Sacred Lists (${prioritizedGroups.length})`
              }
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {prioritizedGroups.map(renderGroupCard)}
            </div>
          </section>
        )}

        {/* Tab: Global Discovery & Search */}
        {activeTab === "discover" && (
          <section className="max-w-5xl mx-auto">
            <LotusDivider label="Discover Sacred Places Across Bharat & Beyond" />
            <DiscoveryView onOpenGroup={(id) => setSelectedGroupId(id)} />
          </section>
        )}

        {/* Tab: Festival & Temple Calendar */}
        {activeTab === "calendar" && (
          <section className="max-w-5xl mx-auto">
            <LotusDivider label="Festival & Temple Calendar · 2027 Guide" />
            <FestivalCalendarView onOpenGroup={(id) => setSelectedGroupId(id)} />
          </section>
        )}

        {/* Tab: Offline Yatra Mode */}
        {activeTab === "offline" && (
          <section className="max-w-5xl mx-auto">
            <LotusDivider label="Offline Yatra Mode · Saved Guides & Maps" />
            <OfflineYatraView
              onOpenGroup={(id) => setSelectedGroupId(id)}
              onNotify={showToast}
            />
          </section>
        )}

        {/* Tab: Near Me */}
        {activeTab === "near" && (
          <section className="max-w-4xl mx-auto">
            <LotusDivider label="Nearest Sacred Sites" />
            {!state.lastLocation ? (
              <div className="temple-card rounded-3xl p-8 text-center">
                <Compass className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--accent-2)" }} />
                <h3 className="font-display text-2xl text-white">
                  Enter a location above to begin
                </h3>
                <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                  Search any city or tap GPS to rank nearby temples & sacred lakes by distance.
                </p>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <p className="text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
                    Closest sites to{" "}
                    <strong style={{ color: "var(--accent-2)" }}>{state.lastLocation.label}</strong>
                    {deityFilter !== "all" && (
                      <>
                        {" "}
                        · <strong className="text-white">{activeTheme.label}</strong>
                      </>
                    )}
                  </p>
                  <div className="flex gap-1.5">
                    {(["major", "all"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setNearFilter(f)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer ${
                          nearFilter === f
                            ? "theme-btn border-transparent"
                            : "bg-white/5 border-white/15 text-white/75"
                        }`}
                      >
                        {f === "major" ? "Major Lists Only" : "All Circuits"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {nearbySites.map((s) => {
                    const visited = Boolean(activeVisits[s.id]);
                    const isClose = s.distance <= 25;
                    return (
                      <div
                        key={s.id}
                        className={`temple-card rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          visited ? "border-emerald-500/45" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={s.groupImage}
                            alt={s.groupTitle}
                            className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: "var(--accent-2)" }}>
                              {s.groupTitle} · {s.deity}
                            </p>
                            <h3 className="font-semibold text-sm sm:text-base text-white truncate">
                              {s.name}
                            </h3>
                            <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                              {s.location}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              isClose
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                                : "bg-black/45 border border-white/15"
                            }`}
                            style={!isClose ? { color: "var(--accent-2)" } : undefined}
                          >
                            {formatDistance(s.distance)}
                          </span>

                          <button
                            onClick={() => handleToggleVisit(s)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                              !isSignedIn
                                ? "bg-white/10 border border-white/25 text-white/85 hover:bg-white/20"
                                : visited
                                ? "bg-emerald-500/25 border border-emerald-400/50 text-emerald-200"
                                : "theme-btn hover:brightness-110"
                            }`}
                          >
                            {!isSignedIn ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                Sign in
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {visited
                                  ? activeVisits[s.id]?.verifiedByGps
                                    ? "Gold ✓"
                                    : "Silver"
                                  : "Check In"}
                              </>
                            )}
                          </button>

                          <a
                            href={s.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl bg-white/10 hover:bg-white/20 p-2 text-white transition"
                            aria-label="Open in Google Maps"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Tab: Badges Trophy Wall & Personal Progress Dashboard */}
        {activeTab === "badges" && (
          <section>
            <LotusDivider label="Your Pilgrimage Dashboard & Badges" />
            <ProgressDashboard
              visits={activeVisits}
              isSignedIn={isSignedIn}
              hideFromLeaderboard={Boolean(state.hideFromLeaderboard)}
              onToggleLeaderboardVisibility={(hide) => {
                setState((prev) => ({ ...prev, hideFromLeaderboard: hide }));
                showToast(
                  hide
                    ? "Hidden from public leaderboard."
                    : "Visible on active pilgrim leaderboard."
                );
              }}
              pilgrimName={state.pilgrimName || userName || ""}
              onNotify={showToast}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredBadgeGroups.map((group) => {
                const done = group.sites.filter((s) => Boolean(activeVisits[s.id])).length;
                const verifiedDone = group.sites.filter((s) =>
                  Boolean(activeVisits[s.id]?.verifiedByGps)
                ).length;
                const total = group.sites.length;
                const isGoldUnlocked = verifiedDone >= total && total > 0;
                const isMixedUnlocked =
                  done >= total && total > 0 && verifiedDone > 0 && !isGoldUnlocked;
                const isSilverUnlocked =
                  done >= total && total > 0 && verifiedDone === 0;
                const isUnlocked = isGoldUnlocked || isMixedUnlocked || isSilverUnlocked;
                return (
                  <div
                    key={group.id}
                    className={`temple-card rounded-3xl p-5 text-center flex flex-col items-center justify-between ${
                      isMixedUnlocked
                        ? "border-2 border-[#D4AF37]"
                        : isUnlocked
                        ? "ring-2"
                        : "opacity-92"
                    }`}
                  >
                    <div className="flex flex-col items-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={group.image}
                        alt={group.title}
                        className={`w-24 h-24 rounded-full object-cover object-[50%_20%] mb-3 ${
                          isGoldUnlocked
                            ? "border-2 border-amber-300 shadow-2xl"
                            : isMixedUnlocked
                            ? "border-[3px] border-[#D4AF37] ring-2 ring-inset ring-slate-200 shadow-2xl"
                            : isSilverUnlocked
                            ? "border-2 border-slate-200 shadow-2xl"
                            : "border-2 border-white/25 grayscale-[35%]"
                        }`}
                      />

                      <p className="font-sanskrit text-xs" style={{ color: "var(--accent-2)" }}>
                        {group.badgeSanskrit}
                      </p>
                      <h3 className="font-display text-xl text-white mt-0.5">
                        {group.badgeTitle}
                      </h3>
                      <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                        {group.title} • {done}/{total}
                      </p>
                    </div>

                    <button
                      onClick={() => setBadgeGroup(group)}
                      className={`mt-4 w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                        isGoldUnlocked
                          ? "gold-shimmer text-[#111]"
                          : isMixedUnlocked
                          ? "bg-slate-200 border-2 border-[#D4AF37] text-[#0F172A]"
                          : isSilverUnlocked
                          ? "bg-slate-200 text-[#0F172A]"
                          : done >= 1
                          ? "theme-btn hover:brightness-110"
                          : "bg-white/5 border border-white/20 text-white hover:bg-white/15"
                      }`}
                    >
                      {isGoldUnlocked ? (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          Share Gold Seal
                        </>
                      ) : isMixedUnlocked ? (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          Share Gold • Silver Seal
                        </>
                      ) : isSilverUnlocked ? (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          Share Silver Seal
                        </>
                      ) : done >= 1 ? (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          Share Milestone ({done}/{total})
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Preview Badge ({total - done} left)
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Tab: Global Leaderboard */}
        {activeTab === "leaderboard" && (() => {
          const myEntry = leaderboardMyEntry ?? leaderboard.find((e) => e.isCurrentUser) ?? null;
          const topThree = leaderboardPage === 1 ? leaderboard.slice(0, 3) : [];
          const rest = leaderboardPage === 1 ? leaderboard.slice(3) : leaderboard;
          const renderAvatar = (entry: LeaderboardEntry, sizeClass: string, ringClass: string) =>
            entry.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={entry.avatar}
                alt={entry.name}
                className={`${sizeClass} rounded-full object-cover border-2 ${ringClass}`}
              />
            ) : (
              <div
                className={`${sizeClass} rounded-full flex items-center justify-center font-display font-bold text-white border-2 ${ringClass} bg-white/10`}
              >
                {entry.name.charAt(0).toUpperCase() || "Y"}
              </div>
            );

          return (
            <section className="max-w-4xl mx-auto">
              <LotusDivider label="Active Pilgrim Leaderboard" />

              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <p className="text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
                  {leaderboardScopeNote ||
                    (leaderboardTotal > 0
                      ? `Paginated ranking across ${leaderboardTotal} active pilgrim${leaderboardTotal === 1 ? "" : "s"} (Gold location-verified checks only).`
                      : "Ranked across active accounts by Gold location-verified seals, then total Gold check-ins. Opted-out profiles are excluded.")}
                </p>
                <button
                  type="button"
                  onClick={() => fetchLeaderboard(leaderboardPage)}
                  disabled={leaderboardLoading}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 border px-3.5 py-1.5 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${leaderboardLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>

              {isSignedIn && myEntry && (
                <div
                  className="temple-card rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3 ring-1"
                  style={{ borderColor: "var(--accent-2)" }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-display text-lg font-bold shrink-0"
                      style={{
                        background: "linear-gradient(135deg, var(--btn-from), var(--accent-2))",
                        color: "#111",
                      }}
                    >
                      #{myEntry.rank}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        Your Current Rank · {myEntry.name}
                      </p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {myEntry.verifiedSites === 0
                          ? "Verify your first temple within 10 km to climb the ranks!"
                          : `${myEntry.badgesEarned} badge${myEntry.badgesEarned === 1 ? "" : "s"} earned · ${myEntry.verifiedSites} GPS-verified site${myEntry.verifiedSites === 1 ? "" : "s"}`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("lists")}
                    className="theme-btn rounded-full px-3.5 py-1.5 text-xs font-bold hover:brightness-110 transition cursor-pointer"
                  >
                    Continue Yatra
                  </button>
                </div>
              )}

              {leaderboardLoading && leaderboard.length === 0 ? (
                <div className="temple-card rounded-3xl p-10 text-center">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" style={{ color: "var(--accent-2)" }} />
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                    Gathering sacred rankings…
                  </p>
                </div>
              ) : leaderboardError ? (
                <div className="temple-card rounded-3xl p-8 text-center space-y-3">
                  <p className="text-sm text-rose-300">{leaderboardError}</p>
                  <button
                    type="button"
                    onClick={() => fetchLeaderboard(leaderboardPage)}
                    className="theme-btn rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Try Again
                  </button>
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="temple-card rounded-3xl p-10 text-center">
                  <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--accent-2)" }} />
                  <h3 className="font-display text-2xl text-white">
                    Be the first pilgrim on the board!
                  </h3>
                  <p className="text-sm mt-1 max-w-md mx-auto" style={{ color: "var(--text-muted)" }}>
                    Visit any sacred temple and verify your live GPS check-in (within 10 km) to claim Rank #1.
                  </p>
                </div>
              ) : (
                <>
                  {/* Top 3 Podium (Page 1 only) */}
                  {topThree.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 items-end">
                    {topThree.map((entry) => {
                      const isFirst = entry.rank === 1;
                      const isSecond = entry.rank === 2;
                      const medalLabel = isFirst ? "#1 Gold" : isSecond ? "#2 Silver" : "#3 Bronze";
                      const ringClass = isFirst
                        ? "border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.45)]"
                        : isSecond
                        ? "border-slate-300"
                        : "border-orange-400";
                      const pillStyle = isFirst
                        ? "bg-amber-400/20 text-amber-200 border-amber-300/60"
                        : isSecond
                        ? "bg-slate-300/15 text-slate-200 border-slate-300/50"
                        : "bg-orange-400/20 text-orange-200 border-orange-400/50";
                      const orderClass = isFirst
                        ? "order-1 sm:order-2 sm:-translate-y-2"
                        : isSecond
                        ? "order-2 sm:order-1"
                        : "order-3";
                      const themeMeta = getTheme(entry.theme as ThemeId);

                      return (
                        <div
                          key={`${entry.rank}-${entry.name}`}
                          className={`temple-card rounded-3xl p-5 text-center flex flex-col items-center ${orderClass} ${
                            entry.isCurrentUser ? "ring-2" : ""
                          }`}
                          style={entry.isCurrentUser ? { borderColor: "var(--accent-2)" } : undefined}
                        >
                          <div className="flex items-center gap-1 mb-2.5">
                            {isFirst && <Crown className="w-4 h-4 text-amber-300" />}
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${pillStyle}`}>
                              {medalLabel}
                            </span>
                          </div>

                          {renderAvatar(
                            entry,
                            isFirst ? "w-20 h-20 text-2xl" : "w-16 h-16 text-xl",
                            ringClass
                          )}

                          <h3 className="font-display text-xl text-white mt-3 truncate max-w-full flex items-center gap-1.5">
                            <span className="truncate">{entry.name}</span>
                            {entry.isCurrentUser && (
                              <span
                                className="rounded-full px-1.5 py-0.5 text-[10px] font-sans font-bold text-[#111] shrink-0"
                                style={{ background: "var(--accent-2)" }}
                              >
                                You
                              </span>
                            )}
                          </h3>

                          <span
                            className="mt-1 rounded-full bg-white/5 border border-white/15 px-2.5 py-0.5 text-[11px]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {themeMeta.label}
                          </span>

                          <div className="mt-4 grid grid-cols-2 gap-2 w-full">
                            <div className="rounded-xl bg-black/35 border border-white/10 py-2">
                              <p className="font-display text-lg text-white leading-none">
                                {entry.verifiedSites}
                              </p>
                              <p className="text-[10px] uppercase tracking-wider mt-0.5" style={{ color: "var(--text-muted)" }}>
                                Verified
                              </p>
                            </div>
                            <div className="rounded-xl bg-black/35 border border-white/10 py-2">
                              <p className="font-display text-lg leading-none" style={{ color: "var(--accent-2)" }}>
                                {entry.badgesEarned}
                              </p>
                              <p className="text-[10px] uppercase tracking-wider mt-0.5" style={{ color: "var(--text-muted)" }}>
                                Badges
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  )}

                  {/* Ranks #4+ */}
                  {rest.length > 0 && (
                    <div className="space-y-2">
                      {rest.map((entry) => {
                        const themeMeta = getTheme(entry.theme as ThemeId);
                        return (
                          <div
                            key={`${entry.rank}-${entry.name}`}
                            className={`temple-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 ${
                              entry.isCurrentUser ? "ring-1" : ""
                            }`}
                            style={entry.isCurrentUser ? { borderColor: "var(--accent-2)" } : undefined}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-8 text-center font-display text-base font-bold shrink-0"
                                style={{ color: "var(--accent-2)" }}
                              >
                                #{entry.rank}
                              </span>
                              {renderAvatar(entry, "w-10 h-10 text-sm shrink-0", "border-white/25")}
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                                  <span className="truncate">{entry.name}</span>
                                  {entry.isCurrentUser && (
                                    <span
                                      className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-[#111] shrink-0"
                                      style={{ background: "var(--accent-2)" }}
                                    >
                                      You
                                    </span>
                                  )}
                                </p>
                                <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                                  {themeMeta.label}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 sm:gap-5 shrink-0 text-right">
                              <div>
                                <p className="text-sm font-bold text-white leading-none">
                                  {entry.verifiedSites}
                                </p>
                                <p className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                                  Sites
                                </p>
                              </div>
                              <div>
                                <p className="text-sm font-bold leading-none" style={{ color: "var(--accent-2)" }}>
                                  {entry.badgesEarned}
                                </p>
                                <p className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                                  Badges
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {leaderboardTotalPages > 1 && (
                    <div className="mt-5 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        disabled={leaderboardPage <= 1 || leaderboardLoading}
                        onClick={() => setLeaderboardPage((p) => Math.max(1, p - 1))}
                        className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                      >
                        ← Previous
                      </button>
                      <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                        Page {leaderboardPage} of {leaderboardTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={leaderboardPage >= leaderboardTotalPages || leaderboardLoading}
                        onClick={() => setLeaderboardPage((p) => Math.min(leaderboardTotalPages, p + 1))}
                        className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </>
              )}

              <p className="mt-6 text-center text-[11px] opacity-75" style={{ color: "var(--text-muted)" }}>
                Only display names, theme, and verified counts are shown — emails, GPS coordinates, and notes stay private.
              </p>
            </section>
          );
        })()}

        {/* Footer */}
        <footer
          className="mt-16 pt-8 border-t text-center space-y-3"
          style={{ borderColor: "var(--border-color)" }}
        >
          <p className="font-sanskrit text-sm" style={{ color: "var(--accent-2)" }}>
            {activeTheme.mantra}
          </p>
          <div className="flex items-center justify-center gap-4 text-xs" style={{ color: "var(--text-muted)" }}>
            <Link href="/privacy" className="hover:text-white underline-offset-4 hover:underline transition">
              Privacy Policy
            </Link>
            <span className="opacity-40">•</span>
            <Link href="/terms" className="hover:text-white underline-offset-4 hover:underline transition">
              Terms of Use
            </Link>
          </div>
          <p className="text-[11px] opacity-65" style={{ color: "var(--text-muted)" }}>
            Punya Yatra · Sacred Pilgrimage Tracker · {activeTheme.label} Edition
          </p>
        </footer>
      </main>

      {/* Modals */}
      {selectedGroup && (
        <GroupDetailModal
          group={selectedGroup}
          visits={activeVisits}
          userLocation={state.lastLocation ?? null}
          isSignedIn={isSignedIn}
          onRequireAuth={() =>
            requireAuth("Sign in with Google to verify live GPS & track progress.")
          }
          onToggleVisit={(site) => handleToggleVisit(site)}
          onUpdateNote={handleUpdateNote}
          onUpdateVisitDate={handleUpdateVisitDate}
          showAllLocations={groupShowAllLocations}
          onShowAllLocationsChange={setGroupShowAllLocations}
          onOpenBadge={(g) => setBadgeGroup(g)}
          onClose={() => setSelectedGroupId(null)}
        />
      )}

      {badgeGroup && (
        <BadgeShareModal
          group={badgeGroup}
          pilgrimName={state.pilgrimName || userName || ""}
          onPilgrimNameChange={(name) =>
            setState((prev) => ({ ...prev, pilgrimName: name }))
          }
          completedCount={
            badgeGroup.sites.filter((s) => Boolean(activeVisits[s.id])).length
          }
          verifiedCount={
            badgeGroup.sites.filter((s) =>
              Boolean(activeVisits[s.id]?.verifiedByGps)
            ).length
          }
          totalCount={badgeGroup.sites.length}
          completedDate={getCompletionDate(badgeGroup)}
          silverCompletedDate={getSilverCompletionDate(badgeGroup)}
          themeId={deityFilter}
          isSignedIn={isSignedIn}
          onRequireAuth={() => {
            setBadgeGroup(null);
            requireAuth("Sign in with Google to earn & share achievement badges.");
          }}
          onClose={() => setBadgeGroup(null)}
        />
      )}

      {authModalOpen && (
        <AuthModal
          pilgrimName={state.pilgrimName}
          onPilgrimNameChange={(name) =>
            setState((prev) => ({ ...prev, pilgrimName: name }))
          }
          reason={authReason}
          onClose={() => {
            setAuthModalOpen(false);
            setAuthReason(null);
          }}
        />
      )}

      {verifySite && (
        <GpsVerifyModal
          site={verifySite}
          userId={userKey}
          onVerified={handleGpsVerified}
          onQueuedOffline={(queuedSite) => {
            setPendingCheckins(loadPendingCheckins(userKey));
            showToast(`Saved ${queuedSite.name} offline — will verify when online!`);
          }}
          onLogUnverified={handleLogUnverifiedVisit}
          onClose={() => setVerifySite(null)}
        />
      )}

      {toast && (
        <div
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[60] max-w-[calc(100vw-2rem)] text-center rounded-full bg-black/90 border px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-2xl backdrop-blur-md"
          style={{ borderColor: "var(--accent-2)" }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
