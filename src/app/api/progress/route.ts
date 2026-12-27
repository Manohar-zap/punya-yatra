import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  buildStoredPayload,
  expandStoredVisits,
  VALID_SITE_IDS,
  type StoredYatraV2,
} from "@/lib/compactProgress";

const VALID_THEMES = new Set([
  "all",
  "shiva",
  "shakti",
  "vishnu",
  "brahma",
  "ganesha",
  "murugan",
  "ayyappa",
  "rivers",
  "navagraha",
]);

const MAX_METADATA_BYTES = 7800;

function stripCtrl(s: string): string {
  return s.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const stored = (user.privateMetadata?.yatra ?? {}) as StoredYatraV2;

    return NextResponse.json(
      {
        visits: expandStoredVisits(stored),
        pilgrimName: typeof stored.n === "string" ? stored.n : "",
        selectedTheme:
          typeof stored.t === "string" && VALID_THEMES.has(stored.t)
            ? stored.t
            : undefined,
      },
      {
        headers: {
          "Cache-Control": "no-store, private",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved progress" },
      { status: 500 }
    );
  }
}

function normalizePastDate(raw: unknown): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (typeof raw !== "string") return `${todayIso}T00:00:00.000Z`;
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return `${todayIso}T00:00:00.000Z`;
  const dateOnly = `${m[1]}-${m[2]}-${m[3]}`;
  if (dateOnly < "2000-01-01" || dateOnly > todayIso) {
    return `${todayIso}T00:00:00.000Z`;
  }
  return `${dateOnly}T00:00:00.000Z`;
}

// PUT /api/progress updates preferences (name, theme), notes on ANY saved visit,
// AND lets users log/edit UNVERIFIED (Silver) past visits with editable dates.
// Gold (verifiedByGps: true) check-ins MUST pass live GPS geofencing via POST /api/checkin
// and their date can NEVER be modified here!
export async function PUT(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`progress:${userId}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many updates. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const stored = (user.privateMetadata?.yatra ?? {}) as StoredYatraV2;
    const visits = expandStoredVisits(stored);

    if (
      body.visits &&
      typeof body.visits === "object" &&
      !Array.isArray(body.visits)
    ) {
      const incoming = body.visits as Record<string, unknown>;
      for (const [id, inc] of Object.entries(incoming)) {
        if (!VALID_SITE_IDS.has(id)) continue;
        if (!inc || typeof inc !== "object" || Array.isArray(inc)) continue;
        const rec = inc as Record<string, unknown>;
        const note =
          typeof rec.note === "string"
            ? stripCtrl(rec.note).slice(0, 140)
            : "";

        const existing = visits[id];
        if (existing?.verifiedByGps === true) {
          // Gold GPS-verified visit: ONLY allow editing note (never alter date or verified flag)
          if (note) {
            existing.note = note;
          } else {
            delete existing.note;
          }
        } else if (existing) {
          // Silver unverified visit: allow updating date & note (force verifiedByGps: false)
          existing.verifiedByGps = false;
          if (typeof rec.visitedAt === "string") {
            existing.visitedAt = normalizePastDate(rec.visitedAt);
          }
          if (note) {
            existing.note = note;
          } else {
            delete existing.note;
          }
        } else if (rec.verifiedByGps === false) {
          // New Silver self-logged past visit (strictly NEVER allowed to set verifiedByGps: true)
          visits[id] = {
            visitedAt: normalizePastDate(rec.visitedAt),
            verifiedByGps: false,
            ...(note ? { note } : {}),
          };
        }
      }
    }

    const pilgrimName =
      typeof body.pilgrimName === "string"
        ? stripCtrl(body.pilgrimName).slice(0, 32)
        : stored.n;
    const selectedTheme =
      typeof body.selectedTheme === "string" && VALID_THEMES.has(body.selectedTheme)
        ? body.selectedTheme
        : stored.t;

    const payload = buildStoredPayload({
      visits,
      pilgrimName,
      selectedTheme,
    });

    if (Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_METADATA_BYTES) {
      return NextResponse.json(
        {
          error:
            "Your reflections exceeded cloud storage capacity. Please shorten a few notes.",
        },
        { status: 413 }
      );
    }

    await client.users.updateUserMetadata(userId, {
      privateMetadata: { yatra: payload },
    });

    return NextResponse.json(
      { ok: true, savedCount: Object.keys(visits).length },
      {
        headers: {
          "Cache-Control": "no-store, private",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save preferences" },
      { status: 500 }
    );
  }
}
