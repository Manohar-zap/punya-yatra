export interface PendingCheckin {
  siteId: string;
  siteName: string;
  lat: number;
  lng: number;
  accuracy: number;
  distanceKm: number;
  directZone: boolean;
  capturedAt: string;
  attempts: number;
  lastError?: string;
  status: "pending" | "failed";
}

export interface VerifiedSyncResult {
  siteId: string;
  visitedAt: string;
  distanceKm: number;
  directZone: boolean;
}

export interface SyncQueueOutcome {
  verified: VerifiedSyncResult[];
  stillPending: PendingCheckin[];
  failed: PendingCheckin[];
}

const QUEUE_KEY_PREFIX = "punya-yatra:pending-checkins:v1:";
const MAX_QUEUE_ITEMS = 50;

function getStorageKey(userId: string): string {
  return `${QUEUE_KEY_PREFIX}${userId}`;
}

export function loadPendingCheckins(userId: string | undefined): PendingCheckin[] {
  if (!userId || typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingCheckin =>
        Boolean(
          item &&
            typeof item === "object" &&
            typeof item.siteId === "string" &&
            typeof item.lat === "number" &&
            Number.isFinite(item.lat) &&
            typeof item.lng === "number" &&
            Number.isFinite(item.lng) &&
            typeof item.accuracy === "number" &&
            Number.isFinite(item.accuracy) &&
            item.accuracy > 0
        )
    );
  } catch {
    return [];
  }
}

export function savePendingCheckins(
  userId: string | undefined,
  items: PendingCheckin[]
): boolean {
  if (!userId || typeof window === "undefined") return false;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(getStorageKey(userId));
    } else {
      window.localStorage.setItem(
        getStorageKey(userId),
        JSON.stringify(items.slice(0, MAX_QUEUE_ITEMS))
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function enqueuePendingCheckin(
  userId: string | undefined,
  item: Omit<PendingCheckin, "attempts" | "status">
): { ok: boolean; items: PendingCheckin[] } {
  if (!userId) return { ok: false, items: [] };
  const existing = loadPendingCheckins(userId).filter((p) => p.siteId !== item.siteId);
  const nextItem: PendingCheckin = {
    ...item,
    attempts: 0,
    status: "pending",
  };
  const next = [nextItem, ...existing].slice(0, MAX_QUEUE_ITEMS);
  const ok = savePendingCheckins(userId, next);
  return { ok, items: next };
}

export function removePendingCheckin(
  userId: string | undefined,
  siteId: string
): PendingCheckin[] {
  if (!userId) return [];
  const next = loadPendingCheckins(userId).filter((p) => p.siteId !== siteId);
  savePendingCheckins(userId, next);
  return next;
}

/**
 * Fetches /api/checkin with a timeout so slow 2G/temple-zone networks
 * cleanly fall back to the offline queue instead of hanging indefinitely.
 */
export async function postCheckinWithTimeout(
  payload: { siteId: string; lat: number; lng: number; accuracy: number },
  timeoutMs = 12_000,
  fetchImpl: typeof fetch = fetch
): Promise<{
  kind: "ok" | "already_verified" | "retryable_network" | "rejected";
  status?: number;
  data?: {
    ok?: boolean;
    alreadyVerified?: boolean;
    distanceKm?: number;
    directZone?: boolean;
    visitedAt?: string;
    error?: string;
  };
}> {
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const res = await fetchImpl("/api/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      ...(controller ? { signal: controller.signal } : {}),
    });

    let data: {
      ok?: boolean;
      alreadyVerified?: boolean;
      distanceKm?: number;
      directZone?: boolean;
      visitedAt?: string;
      error?: string;
    } = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (res.status === 409 && data.alreadyVerified) {
      return { kind: "already_verified", status: res.status, data };
    }
    if (res.ok && data.ok) {
      return { kind: "ok", status: res.status, data };
    }
    // Transient server/proxy errors or rate limits -> keep safely queued to retry later
    if (res.status >= 500 || res.status === 429 || res.status === 408 || res.status === 409) {
      return { kind: "retryable_network", status: res.status, data };
    }
    // Permanent validation rejection (400/401/403/422)
    return { kind: "rejected", status: res.status, data };
  } catch {
    return { kind: "retryable_network" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Drains queued check-ins for a signed-in user against the server.
 * Verified entries (and their raw coordinates) are immediately removed from localStorage.
 */
export async function syncPendingCheckins(
  userId: string | undefined,
  fetchImpl: typeof fetch = fetch
): Promise<SyncQueueOutcome> {
  if (!userId) return { verified: [], stillPending: [], failed: [] };

  const queue = loadPendingCheckins(userId);
  if (queue.length === 0) {
    return { verified: [], stillPending: [], failed: [] };
  }

  const verified: VerifiedSyncResult[] = [];
  const stillPending: PendingCheckin[] = [];
  const failed: PendingCheckin[] = [];

  for (const item of queue) {
    if (item.status === "failed") {
      failed.push(item);
      continue;
    }

    const result = await postCheckinWithTimeout(
      {
        siteId: item.siteId,
        lat: item.lat,
        lng: item.lng,
        accuracy: item.accuracy,
      },
      12_000,
      fetchImpl
    );

    if (result.kind === "ok" || result.kind === "already_verified") {
      verified.push({
        siteId: item.siteId,
        visitedAt: result.data?.visitedAt ?? new Date().toISOString(),
        distanceKm: result.data?.distanceKm ?? item.distanceKm,
        directZone: Boolean(result.data?.directZone ?? item.directZone),
      });
      continue; // immediately dropped from local queue (wipes raw coords)
    }

    if (result.kind === "retryable_network") {
      stillPending.push({
        ...item,
        attempts: item.attempts + 1,
        lastError:
          result.data?.error ||
          "Waiting for a stronger internet connection to verify with server.",
        status: "pending",
      });
      continue;
    }

    // Permanent rejection (400 / 401 / 403 / 422) -> mark failed so user can inspect or dismiss
    failed.push({
      ...item,
      attempts: item.attempts + 1,
      lastError:
        result.data?.error ||
        "Server could not verify this queued location fix.",
      status: "failed",
    });
  }

  savePendingCheckins(userId, [...stillPending, ...failed]);
  return { verified, stillPending, failed };
}
