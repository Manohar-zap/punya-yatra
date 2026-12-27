import { ImageResponse } from "next/og";

export const alt = "Punya Yatra · Sacred Pilgrimage Tracker of Bharat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(ellipse 80% 70% at 50% 30%, #4d1620 0%, #24090e 55%, #120407 100%)",
          position: "relative",
          padding: 60,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 28,
            border: "3px solid #D4AF37",
            borderRadius: 28,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 40,
            border: "1px solid rgba(246, 215, 118, 0.45)",
            borderRadius: 20,
            display: "flex",
          }}
        />
        <svg viewBox="0 0 100 100" width="120" height="120" fill="none" style={{ marginBottom: 18 }}>
          <circle cx="50" cy="50" r="39" stroke="#D4AF37" strokeWidth="2.4" strokeDasharray="3.5 4.5" />
          <path d="M50 13 C57.5 28 57.5 39 50 48 C42.5 39 42.5 28 50 13Z" fill="#F6D776" />
          <path d="M50 87 C57.5 72 57.5 61 50 52 C42.5 61 42.5 72 50 87Z" fill="#FF9933" />
          <path d="M13 50 C28 42.5 39 42.5 48 50 C39 57.5 28 57.5 13 50Z" fill="#FF9933" />
          <path d="M87 50 C72 42.5 61 42.5 52 50 C61 57.5 72 57.5 87 50Z" fill="#F6D776" />
          <path d="M23 23 C36 30 41 37 47 47 C37 41 30 36 23 23Z" fill="#F6D776" opacity="0.72" />
          <path d="M77 23 C64 30 59 37 53 47 C63 41 70 36 77 23Z" fill="#F6D776" opacity="0.72" />
          <path d="M23 77 C36 70 41 63 47 53 C37 59 30 64 23 77Z" fill="#F6D776" opacity="0.72" />
          <path d="M77 77 C64 70 59 63 53 53 C63 59 70 64 77 77Z" fill="#F6D776" opacity="0.72" />
          <circle cx="50" cy="50" r="8.5" fill="#24090E" stroke="#F6D776" strokeWidth="2.8" />
          <circle cx="50" cy="50" r="3.4" fill="#F6D776" />
        </svg>
        <div
          style={{
            fontSize: 74,
            fontWeight: 800,
            color: "#FDF4DF",
            letterSpacing: "-0.02em",
            display: "flex",
          }}
        >
          Punya Yatra
        </div>
        <div
          style={{
            fontSize: 32,
            color: "#F6D776",
            marginTop: 8,
            display: "flex",
          }}
        >
          पुण्य यात्रा • Sacred Pilgrimage Tracker
        </div>
        <div
          style={{
            fontSize: 24,
            color: "#D7C2A3",
            marginTop: 26,
            maxWidth: 860,
            textAlign: "center",
            display: "flex",
          }}
        >
          34 Sacred Circuits • 633 Shrines • Live GPS Check-In • Shareable Badges
        </div>
      </div>
    ),
    { ...size }
  );
}
