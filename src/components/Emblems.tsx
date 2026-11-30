// Hand-drawn emblems for each verse, taken from the verse's own imagery.
// Drawn in currentColor (+ an accent) so nodes can tint them per state.

type P = { className?: string; accent?: string };
const S = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    {children}
  </svg>
);

export const EMBLEMS = {
  // Doha 1 — "nij manu mukuru sudhari": the mirror of the mind
  mirror: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <ellipse cx="24" cy="19" rx="11" ry="13" />
      <path d="M24 32v11M19 43h10" />
      <path d="M19 14c1.5-2.5 4-3.5 6.5-3" stroke={accent} />
      <path d="m30 9 1.2-2.6L32.4 9l2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6L27.4 10Z" fill={accent} stroke="none" />
    </S>
  ),
  // Doha 2 — "Pavan Kumar": son of the wind
  wind: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <path d="M6 18h22a5 5 0 1 0-5-5" />
      <path d="M6 26h30a5 5 0 1 1-5 5" stroke={accent} />
      <path d="M6 34h14" />
    </S>
  ),
  // Chaupai 1 — "gyan gun sagar": ocean of wisdom; three worlds
  ocean: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <path d="M5 28c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 6-3" />
      <path d="M5 36c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 6-3" />
      <circle cx="14" cy="13" r="2.2" fill={accent} stroke="none" />
      <circle cx="24" cy="10" r="2.2" fill={accent} stroke="none" />
      <circle cx="34" cy="13" r="2.2" fill={accent} stroke="none" />
    </S>
  ),
  // Chaupai 2 — "atulit bal dhama": abode of strength — the gada (mace)
  gada: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <path d="m10 38 15-15" />
      <circle cx="31" cy="17" r="9" fill={accent} fillOpacity={0.25} />
      <path d="M31 8v-3M40 17h3M31 26v1M22 17h-1" />
      <path d="m8 40 4-4" strokeWidth={4} />
    </S>
  ),
  // Chaupai 3 — "Bajrangi": limbs like the vajra
  vajra: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <path d="M24 4v40" />
      <circle cx="24" cy="24" r="3.5" fill={accent} stroke="none" />
      <path d="M24 8c-6 3-7 8-4 13M24 8c6 3 7 8 4 13M24 40c-6-3-7-8-4-13M24 40c6-3 7-8 4-13" />
    </S>
  ),
  // Chaupai 4 — "kanan kundal": earrings, golden complexion
  kundal: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <path d="M24 5v6" />
      <circle cx="24" cy="25" r="12" />
      <circle cx="24" cy="25" r="5.5" fill={accent} fillOpacity={0.35} />
      <path d="M24 37v5" />
    </S>
  ),
  // Chaupai 5 — "dhvaja birajai": the victory flag
  flag: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <path d="M13 44V5" />
      <path d="M13 7c8-2 12 4 23 1-2 5-2 9 0 14-11 3-15-3-23-1Z" fill={accent} fillOpacity={0.35} />
    </S>
  ),
  // Chaupai 6 — "tej pratap": radiance
  sun: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <circle cx="24" cy="24" r="8" fill={accent} fillOpacity={0.35} />
      <path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2" />
    </S>
  ),
  // Section checkpoint — temple gateway
  temple: ({ className, accent = "currentColor" }: P) => (
    <S className={className}>
      <path d="M24 4v4" stroke={accent} />
      <path d="M24 8 15 20h18Z" />
      <path d="M11 20h26M13 20v22M35 20v22M8 42h32" />
      <path d="M20 42V31a4 4 0 0 1 8 0v11" fill={accent} fillOpacity={0.3} />
    </S>
  ),
} as const;

export type EmblemName = keyof typeof EMBLEMS;
