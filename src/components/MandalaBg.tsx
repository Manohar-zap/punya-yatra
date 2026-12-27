"use client";

export function MandalaBg() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      <div className="absolute inset-0 pattern-mandala opacity-70" />

      <svg
        viewBox="0 0 600 600"
        className="absolute -top-64 left-1/2 -translate-x-1/2 w-[780px] h-[780px] animate-slow-spin transition-colors duration-700"
        style={{ color: "var(--mandala-color)" }}
        fill="none"
        stroke="currentColor"
      >
        <circle cx="300" cy="300" r="280" strokeWidth="1.1" />
        <circle cx="300" cy="300" r="245" strokeWidth="0.8" strokeDasharray="6 8" />
        <circle cx="300" cy="300" r="190" strokeWidth="1" />
        <circle cx="300" cy="300" r="130" strokeWidth="0.8" />
        <circle cx="300" cy="300" r="65" strokeWidth="1" />
        {Array.from({ length: 16 }).map((_, i) => {
          const angle = (i * 360) / 16;
          return (
            <g key={i} transform={`rotate(${angle} 300 300)`}>
              <path
                d="M300 20 C328 95 328 165 300 235 C272 165 272 95 300 20 Z"
                strokeWidth="0.9"
              />
              <path
                d="M300 65 C315 110 315 140 300 175 C285 140 285 110 300 65 Z"
                strokeWidth="0.6"
              />
            </g>
          );
        })}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 360) / 12;
          return (
            <g key={`i-${i}`} transform={`rotate(${angle} 300 300)`}>
              <polygon
                points="300,115 335,230 300,260 265,230"
                strokeWidth="0.7"
              />
            </g>
          );
        })}
      </svg>

      <svg
        viewBox="0 0 400 400"
        className="hidden md:block absolute -bottom-44 -right-44 w-[480px] h-[480px] animate-slow-spin transition-colors duration-700"
        style={{
          color: "var(--mandala-color)",
          animationDirection: "reverse",
          animationDuration: "120s",
        }}
        fill="none"
        stroke="currentColor"
      >
        <circle cx="200" cy="200" r="185" strokeWidth="1" />
        <circle cx="200" cy="200" r="140" strokeWidth="0.8" />
        {Array.from({ length: 12 }).map((_, i) => (
          <g key={i} transform={`rotate(${i * 30} 200 200)`}>
            <path
              d="M200 15 C226 80 226 125 200 180 C174 125 174 80 200 15 Z"
              strokeWidth="0.9"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function LotusDivider({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 my-6 select-none">
      <div
        className="h-px flex-1 max-w-[140px]"
        style={{ background: "linear-gradient(to right, transparent, var(--accent-1))" }}
      />
      <span
        className="text-xs tracking-[0.22em] uppercase flex items-center gap-2 font-medium"
        style={{ color: "var(--accent-2)" }}
      >
        <span>✦</span>
        {label ? <span>{label}</span> : <span>ॐ</span>}
        <span>✦</span>
      </span>
      <div
        className="h-px flex-1 max-w-[140px]"
        style={{ background: "linear-gradient(to left, transparent, var(--accent-1))" }}
      />
    </div>
  );
}
