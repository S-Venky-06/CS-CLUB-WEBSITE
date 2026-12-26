const TEAMS = 212, ACROSS = 30, ROWS = Math.ceil(TEAMS / ACROSS);
/** One line per row. Drawn with zero-length round dashes, each row becomes a row of dots. */
const all = Array.from({ length: ROWS }, (_, row) => `M5 ${row * 10 + 5}h${(Math.min(ACROSS, TEAMS - row * ACROSS) - 1) * 10 + 1}`).join("");

/** Every team at HackZero '26 as a dot. Inside a ScrollProgress they go dark until two are left. */
export default function TeamDots({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${ACROSS * 10} ${ROWS * 10}`} fill="none" strokeLinecap="round" strokeWidth="5.5" className={`h-auto w-full overflow-visible ${className}`} role="img" aria-label={`${TEAMS} dots, one for each team. Team DDMM is the second.`}>
      <path d={all} stroke="#2E2042" strokeDasharray="0 10" />
      <path d={all} stroke="#B23A87" strokeDasharray="0 10" className="dots-lit moves" />
      <path d="M5 5h0" stroke="#EDEAF2" />
      <path d="M15 5h0" stroke="#F47820" strokeOpacity="0.28" strokeWidth="15" />
      <path d="M15 5h0" stroke="#F47820" strokeWidth="8.5" />
    </svg>
  );
}
