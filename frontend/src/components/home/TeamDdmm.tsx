import { DDMM_URL } from "@/content/club";
import ScrollProgress from "./ScrollProgress";

const TEAMS = 212, ACROSS = 30;

/** Every team at HackZero '26 as a dot. They go dark one by one until two are left. */
export default function TeamDdmm() {
  const spot = (i: number) => `M${(i % ACROSS) * 10 + 5} ${Math.floor(i / ACROSS) * 10 + 5}h0`;
  const all = Array.from({ length: TEAMS }, (_, i) => spot(i)).join("");
  const tall = Math.ceil(TEAMS / ACROSS) * 10;
  return (
    <ScrollProgress className="relative overflow-clip bg-violet">
      <div className="wide py-20 sm:py-32">
        <h2 className="stretch-in moves text-[clamp(2.9rem,9.4vw,9rem)] font-black leading-[0.88] tracking-[-0.03em]">2nd of {TEAMS} teams.</h2>
        <svg viewBox={`0 0 ${ACROSS * 10} ${tall}`} fill="none" strokeLinecap="round" className="mt-10 h-auto w-full" role="img" aria-label={`${TEAMS} dots, one for each team. Team DDMM is the second.`}>
          <path d={all} stroke="#24102F" strokeWidth="6" />
          <path d={all} stroke="#C3AFCF" strokeWidth="6" className="dots-lit moves" />
          <path d={spot(0)} stroke="#F7F1FA" strokeWidth="6" />
          <path d={spot(1)} stroke="#F47820" strokeWidth="9" />
        </svg>
        <div className="mt-10 grid gap-x-16 gap-y-6 md:grid-cols-[1fr_auto] md:items-end">
          <p className="max-w-[40rem] text-xl sm:text-2xl">
            Team DDMM is our capture-the-flag team. In 2026 they came second at HackZero, a 24-hour national contest run by OWASP at VIT Bhopal. In 2025 they won Inception CTF.
          </p>
          <a href={DDMM_URL} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-14 items-center justify-self-start rounded-full border-2 border-paper px-7 text-lg font-bold hover:bg-paper hover:text-ink">Visit Team DDMM</a>
        </div>
      </div>
    </ScrollProgress>
  );
}
