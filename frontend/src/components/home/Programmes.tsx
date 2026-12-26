import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { programmes } from "@/content/club";
import Packets from "./Packets";
import ScrollProgress from "./ScrollProgress";
import SpotTheFake from "./SpotTheFake";

const [congress, chakravyuh, shastra] = programmes;

export default function Programmes() {
  return (
    <section className="pt-20 sm:pt-28">
      <SectionHeading label="Signature events" title="What We" accent="Run" className="px-4" />
      <div className="page mt-12 space-y-6 sm:mt-16 lg:space-y-10">
        <Panel {...congress} icon="shield"><Packets /></Panel>
        <Panel {...chakravyuh} icon="flag"><Maze /></Panel>
        <Panel {...shastra} icon="sparkles"><SpotTheFake /></Panel>
      </div>
    </section>
  );
}

function Panel({ name, summary, detail, icon, children }: (typeof programmes)[number] & { icon: IconName; children: ReactNode }) {
  return (
    <ScrollProgress as="article" className="panel glass-line">
      <div className="min-w-0">
        <span className="grid size-14 place-items-center rounded-full border border-orange/40 bg-orange/15 text-orange-bright"><Icon name={icon} className="size-6" /></span>
        <h3 className="stretch-in moves mt-6 text-[clamp(2.4rem,11vw,4.75rem)] leading-none tracking-tight lg:text-[clamp(2.75rem,5.6vw,4.75rem)]">{name}</h3>
        <p className="mt-6 max-w-[32rem] text-xl font-semibold">{summary}</p>
        <p className="mt-3 max-w-[32rem] text-lg text-haze">{detail}</p>
      </div>
      {children}
    </ScrollProgress>
  );
}

/**
 * Chakravyuh is the wheel-shaped battle formation from the Mahabharata: rings of soldiers, each
 * with one way through. The orange line finds its way to the middle as the panel scrolls in.
 */
function Maze() {
  const radii = [188, 160, 132, 104, 76, 48];
  const gates = [-90, 35, 170, 265, 110, -20];
  const at = (radius: number, angle: number) => {
    const a = (angle * Math.PI) / 180;
    return `${(radius * Math.cos(a)).toFixed(1)} ${(radius * Math.sin(a)).toFixed(1)}`;
  };
  const walls = radii.map((radius, i) => {
    const half = (15 / radius) * (180 / Math.PI);
    return `M${at(radius, gates[i] + half)}A${radius} ${radius} 0 1 1 ${at(radius, gates[i] - half)}`;
  });
  let way = `M${at(212, gates[0])}`;
  // Each corridor also has one wall across it, on the side the line doesn't take.
  let blocks = "";
  gates.slice(0, -1).forEach((gate, i) => {
    const corridor = radii[i] - 14, turn = ((gates[i + 1] - gate + 540) % 360) - 180;
    way += `L${at(corridor, gate)}A${corridor} ${corridor} 0 0 ${turn > 0 ? 1 : 0} ${at(corridor, gate + turn)}`;
    const wall = gate + turn / 2 + 180;
    blocks += `M${at(radii[i], wall)}L${at(radii[i + 1], wall)}`;
  });
  way += `L${at(20, gates[5])}`;
  return (
    <svg viewBox="-216 -216 432 432" fill="none" aria-hidden="true" className="maze moves mx-auto h-auto w-full max-w-[32rem]">
      <g>
        <path d={walls.join("") + blocks} stroke="#8D4BA8" strokeWidth="6" strokeLinecap="round" />
        <path d={way} pathLength={1} className="maze-way moves" stroke="#F47820" strokeWidth="9" strokeLinejoin="round" />
        <circle r="17" fill="#F47820" className="maze-heart" />
      </g>
    </svg>
  );
}
