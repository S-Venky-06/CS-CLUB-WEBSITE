import { buttonClass } from "@/components/ui/Button";
import Icon from "@/components/ui/icons";
import { DDMM_URL } from "@/content/club";
import ScrollProgress from "./ScrollProgress";
import TeamDots from "./TeamDots";

export default function TeamDdmm() {
  return (
    <ScrollProgress className="page py-20 sm:py-28">
      <div className="glass-prominent glass-line overflow-clip p-6 sm:p-10 lg:p-14">
        <p className="chip"><Icon name="trophy" />Team DDMM</p>
        <h2 className="mt-6 text-[clamp(2.3rem,6.8vw,5.25rem)] leading-none tracking-tight">
          <span className="gradient-text">2nd</span> of 212 teams
        </h2>
        <TeamDots className="mt-10" />
        <div className="mt-10 grid gap-x-16 gap-y-7 md:grid-cols-[1fr_auto] md:items-end">
          <p className="max-w-[42rem] text-lg text-haze sm:text-xl">
            Team DDMM is our capture-the-flag team. In 2026 they came second at HackZero, a 24-hour national contest run by OWASP at VIT Bhopal. In 2025 they won Inception CTF.
          </p>
          <a href={DDMM_URL} target="_blank" rel="noopener noreferrer" className={buttonClass("main", "large")}>Visit Team DDMM <Icon name="external-link" /></a>
        </div>
      </div>
    </ScrollProgress>
  );
}
