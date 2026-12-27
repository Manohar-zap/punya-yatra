import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "16px",
          background:
            "radial-gradient(circle at 30% 25%, #5b1822 0%, #24090e 65%, #130407 100%)",
          border: "3px solid #D4AF37",
        }}
      >
        <svg viewBox="0 0 100 100" width="46" height="46" fill="none">
          <circle cx="50" cy="50" r="39" stroke="#D4AF37" strokeWidth="3" strokeDasharray="4 5" />
          <path d="M50 13 C57.5 28 57.5 39 50 48 C42.5 39 42.5 28 50 13Z" fill="#F6D776" />
          <path d="M50 87 C57.5 72 57.5 61 50 52 C42.5 61 42.5 72 50 87Z" fill="#FF9933" />
          <path d="M13 50 C28 42.5 39 42.5 48 50 C39 57.5 28 57.5 13 50Z" fill="#FF9933" />
          <path d="M87 50 C72 42.5 61 42.5 52 50 C61 57.5 72 57.5 87 50Z" fill="#F6D776" />
          <path d="M23 23 C36 30 41 37 47 47 C37 41 30 36 23 23Z" fill="#F6D776" opacity="0.72" />
          <path d="M77 23 C64 30 59 37 53 47 C63 41 70 36 77 23Z" fill="#F6D776" opacity="0.72" />
          <path d="M23 77 C36 70 41 63 47 53 C37 59 30 64 23 77Z" fill="#F6D776" opacity="0.72" />
          <path d="M77 77 C64 70 59 63 53 53 C63 59 70 64 77 77Z" fill="#F6D776" opacity="0.72" />
          <circle cx="50" cy="50" r="8.5" fill="#24090E" stroke="#F6D776" strokeWidth="3" />
          <circle cx="50" cy="50" r="3.4" fill="#F6D776" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
