interface BrandLogoProps {
  className?: string;
  size?: number;
}

export function BrandLogo({ className = "w-8 h-8", size }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      fill="none"
      aria-label="Punya Yatra Lotus Compass logo"
    >
      <circle
        cx="50"
        cy="50"
        r="39"
        stroke="var(--accent-1)"
        strokeWidth="2.2"
        strokeDasharray="3.5 4.5"
        opacity="0.85"
      />
      {/* Cardinal petals */}
      <path d="M50 13 C57.5 28 57.5 39 50 48 C42.5 39 42.5 28 50 13Z" fill="var(--accent-2)" />
      <path d="M50 87 C57.5 72 57.5 61 50 52 C42.5 61 42.5 72 50 87Z" fill="var(--accent-3)" opacity="0.92" />
      <path d="M13 50 C28 42.5 39 42.5 48 50 C39 57.5 28 57.5 13 50Z" fill="var(--accent-3)" opacity="0.92" />
      <path d="M87 50 C72 42.5 61 42.5 52 50 C61 57.5 72 57.5 87 50Z" fill="var(--accent-2)" />
      {/* Diagonal petals */}
      <path d="M23 23 C36 30 41 37 47 47 C37 41 30 36 23 23Z" fill="var(--accent-2)" opacity="0.68" />
      <path d="M77 23 C64 30 59 37 53 47 C63 41 70 36 77 23Z" fill="var(--accent-2)" opacity="0.68" />
      <path d="M23 77 C36 70 41 63 47 53 C37 59 30 64 23 77Z" fill="var(--accent-2)" opacity="0.68" />
      <path d="M77 77 C64 70 59 63 53 53 C63 59 70 64 77 77Z" fill="var(--accent-2)" opacity="0.68" />
      {/* Inner compass center */}
      <circle cx="50" cy="50" r="8.5" fill="var(--bg-mid)" stroke="var(--accent-2)" strokeWidth="2.6" />
      <circle cx="50" cy="50" r="3.2" fill="var(--accent-2)" />
    </svg>
  );
}
