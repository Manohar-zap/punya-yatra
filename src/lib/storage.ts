import type { AppState } from "@/types/pilgrimage";

const STORAGE_PREFIX = "punya_yatra_state_v2";

export const DEFAULT_STATE: AppState = {
  visits: {},
  customSites: [],
  pilgrimName: "",
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function loadState(userId?: string): AppState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const key = userId ? `${STORAGE_PREFIX}_${userId}` : `${STORAGE_PREFIX}_guest`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_STATE;

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_STATE;

    // Never allow guest state to carry saved visit progress
    const safeVisits =
      userId && isRecord(parsed.visits)
        ? (parsed.visits as AppState["visits"])
        : {};

    const safeTheme =
      typeof parsed.selectedTheme === "string"
        ? (parsed.selectedTheme as AppState["selectedTheme"])
        : undefined;

    const safeName =
      userId && typeof parsed.pilgrimName === "string"
        ? parsed.pilgrimName.slice(0, 32)
        : "";

    const safeLoc =
      isRecord(parsed.lastLocation) &&
      typeof parsed.lastLocation.lat === "number" &&
      typeof parsed.lastLocation.lng === "number" &&
      typeof parsed.lastLocation.label === "string"
        ? (parsed.lastLocation as unknown as AppState["lastLocation"])
        : undefined;

    const safeHide =
      userId && typeof parsed.hideFromLeaderboard === "boolean"
        ? parsed.hideFromLeaderboard
        : undefined;

    return {
      visits: safeVisits,
      customSites: [],
      pilgrimName: safeName,
      selectedTheme: safeTheme,
      lastLocation: safeLoc,
      ...(safeHide !== undefined ? { hideFromLeaderboard: safeHide } : {}),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: AppState, userId?: string): void {
  if (typeof window === "undefined") return;
  try {
    const key = userId ? `${STORAGE_PREFIX}_${userId}` : `${STORAGE_PREFIX}_guest`;
    // Strictly strip visits & pilgrimName when saving guest preferences
    const payload: AppState = userId
      ? {
          visits: state.visits,
          customSites: [],
          pilgrimName: state.pilgrimName.slice(0, 32),
          selectedTheme: state.selectedTheme,
          lastLocation: state.lastLocation,
          ...(typeof state.hideFromLeaderboard === "boolean"
            ? { hideFromLeaderboard: state.hideFromLeaderboard }
            : {}),
        }
      : {
          visits: {},
          customSites: [],
          pilgrimName: "",
          selectedTheme: state.selectedTheme,
          lastLocation: state.lastLocation,
        };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}
