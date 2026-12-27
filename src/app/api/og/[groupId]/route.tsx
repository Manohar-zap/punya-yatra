import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { PILGRIMAGE_GROUPS } from "@/data/pilgrimages";
import { getTheme, type ThemeId } from "@/lib/themes";

export const runtime = "nodejs";

const VALID_THEMES = new Set<ThemeId>([
  "all",
  "shiva",
  "vishnu",
  "brahma",
  "shakti",
  "ganesha",
  "murugan",
  "ayyappa",
  "rivers",
  "navagraha",
]);

function sanitizeName(raw: string | null): string {
  if (!raw) return "Devoted Yatri";
  const cleaned = raw.replace(/[\x00-\x1F\x7F<>]/g, "").trim().slice(0, 32);
  return cleaned || "Devoted Yatri";
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await context.params;
  const group = PILGRIMAGE_GROUPS.find((g) => g.id === groupId);
  if (!group) {
    return new Response("Not found", { status: 404 });
  }

  const sp = req.nextUrl.searchParams;
  const total = group.sites.length;
  const parsedDone = Number.parseInt(sp.get("done") ?? "0", 10);
  const done = Number.isFinite(parsedDone)
    ? Math.max(0, Math.min(total, parsedDone))
    : 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const isUnlocked = done >= total && total > 0;
  const name = sanitizeName(sp.get("name"));
  const rawTheme = (sp.get("theme") ?? "all") as ThemeId;
  const theme = getTheme(VALID_THEMES.has(rawTheme) ? rawTheme : "all");
  const rawTier = sp.get("tier");
  const isSilver = rawTier === "silver";
  const isMixed = rawTier === "mixed";
  const frameHex = isSilver ? "#CBD5E1" : "#D4AF37";
  const innerFrameHex = isSilver || isMixed ? "#CBD5E1" : theme.canvasFrame;
  const accentHex = isSilver ? "#E2E8F0" : isMixed ? "#F1F5F9" : theme.primary;
  const barFrom = isSilver || isMixed ? "#94A3B8" : theme.secondary;
  const barTo = isSilver || isMixed ? "#F1F5F9" : theme.primary;

  // Load local Kangra painting cleanly as base64 data URI (no network roundtrip)
  let artDataUri: string | null = null;
  try {
    const cleanRel = group.image.split("?")[0].replace(/^\//, "");
    const absPath = path.join(process.cwd(), "public", cleanRel);
    if (fs.existsSync(absPath)) {
      const buf = fs.readFileSync(absPath);
      artDataUri = `data:image/jpeg;base64,${buf.toString("base64")}`;
    }
  } catch {
    artDataUri = null;
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `linear-gradient(135deg, ${theme.canvasBgTop} 0%, ${theme.canvasBgMid} 55%, ${theme.canvasBgBot} 100%)`,
          color: "#FDF4DF",
          fontFamily: "Georgia, serif",
          overflow: "hidden",
        }}
      >
        {/* Right-side Kangra painting */}
        {artDataUri && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={artDataUri}
            alt=""
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              width: "62%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.82,
            }}
          />
        )}

        {/* Smooth blending gradient overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(90deg, ${theme.canvasBgTop} 0%, ${theme.canvasBgTop}ee 44%, ${theme.canvasBgMid}66 72%, ${theme.canvasBgBot}22 100%)`,
          }}
        />

        {/* Decorative frame — Gold outer + Silver inner for Mixed tier */}
        <div
          style={{
            position: "absolute",
            inset: 20,
            borderRadius: 24,
            border: `${isMixed ? 5 : 2}px solid ${frameHex}`,
            display: "flex",
          }}
        />
        {isMixed && (
          <div
            style={{
              position: "absolute",
              inset: 30,
              borderRadius: 18,
              border: `2px solid ${innerFrameHex}cc`,
              display: "flex",
            }}
          />
        )}

        {/* Left content column */}
        <div
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "56px 64px",
            width: "70%",
            height: "100%",
          }}
        >
          {/* Brand pill */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 999,
                border: `2px solid ${frameHex}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(0,0,0,0.45)",
                color: accentHex,
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              PY
            </div>
            <div
              style={{
                fontSize: 20,
                letterSpacing: 3,
                color: accentHex,
                textTransform: "uppercase",
                fontFamily: "sans-serif",
                fontWeight: 700,
              }}
            >
              Punya Yatra
            </div>
          </div>

          {/* Center headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                padding: "6px 16px",
                borderRadius: 999,
                border: `1px solid ${frameHex}cc`,
                background: isUnlocked
                  ? `${innerFrameHex}2e`
                  : "rgba(0,0,0,0.45)",
                fontSize: 15,
                letterSpacing: 2,
                color: accentHex,
                textTransform: "uppercase",
                fontFamily: "sans-serif",
                fontWeight: 700,
              }}
            >
              {isUnlocked
                ? isMixed
                  ? "✦ Gold • Silver Seal"
                  : isSilver
                  ? "◇ Silver Seal"
                  : "✦ Gold Seal"
                : done >= 1
                ? "Pilgrimage Milestone"
                : "Sacred Pilgrimage Circuit"}
            </div>

            <div
              style={{
                fontSize: 54,
                fontWeight: 700,
                lineHeight: 1.05,
                color: "#FFF8E7",
                textShadow: "0 4px 20px rgba(0,0,0,0.65)",
              }}
            >
              {group.badgeTitle}
            </div>

            <div
              style={{
                fontSize: 24,
                color: accentHex,
                fontFamily: "sans-serif",
                fontWeight: 600,
              }}
            >
              {group.title}
            </div>

            <div
              style={{
                fontSize: 22,
                color: "rgba(255,248,231,0.9)",
                fontFamily: "sans-serif",
                marginTop: 4,
              }}
            >
              {done >= 1
                ? `${name} · ${done}/${total} Sacred Sites (${pct}%)`
                : `${total} Sacred Sites across Bharat`}
            </div>

            {/* Progress bar */}
            <div
              style={{
                width: 440,
                height: 14,
                borderRadius: 999,
                background: "rgba(0,0,0,0.55)",
                border: "1px solid rgba(255,255,255,0.22)",
                overflow: "hidden",
                display: "flex",
                marginTop: 8,
              }}
            >
              <div
                style={{
                  width: `${Math.max(done >= 1 ? 6 : 0, pct)}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${barFrom}, ${barTo})`,
                }}
              />
            </div>
          </div>

          {/* Footer CTA */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 18,
              color: "rgba(255,248,231,0.78)",
              fontFamily: "sans-serif",
            }}
          >
            <span>punya-yatra-alpha.vercel.app</span>
            <span style={{ color: theme.primary }}>•</span>
            <span style={{ color: theme.primary, fontWeight: 700 }}>
              Tap to start your sacred journey
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    }
  );
}
