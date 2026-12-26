import { programmes } from "@/content/club";
import ScrollProgress from "./ScrollProgress";
import SpotTheFake from "./SpotTheFake";

const [congress, chakravyuh, shastra] = programmes;

export default function Programmes() {
  return (
    <section aria-label="What we run" className="relative">
      <ScrollProgress as="div" className="panel bg-night">
        <div className="wide panel-grid">
          <Words {...congress} />
          <Packets />
        </div>
      </ScrollProgress>
      <ScrollProgress as="div" className="panel bg-magenta">
        <div className="wide panel-grid">
          <Words {...chakravyuh} />
          <Maze />
        </div>
      </ScrollProgress>
      <ScrollProgress as="div" className="panel bg-paper text-ink">
        <div className="wide panel-grid">
          <Words {...shastra} />
          <SpotTheFake />
        </div>
      </ScrollProgress>
    </section>
  );
}

function Words({ name, summary, detail }: (typeof programmes)[number]) {
  return (
    <div className="min-w-0">
      <h2 className="stretch-in moves text-[clamp(2.9rem,min(13vw,7rem),7rem)] lg:text-[clamp(3rem,7vw,7rem)] font-black leading-[0.88] tracking-[-0.03em]">{name}</h2>
      <p className="mt-7 max-w-[32rem] text-xl font-semibold sm:text-2xl">{summary}</p>
      <p className="mt-4 max-w-[32rem] text-lg opacity-85">{detail}</p>
    </div>
  );
}

/** Traffic streaming past. One packet is caught, checked and dropped, again and again. */
function Packets() {
  const lanes = Array.from({ length: 11 }, (_, lane) => Array.from({ length: 8 }, (_, i) => 3 + ((i * 5 + lane * 7 + i * lane) % 11)));
  // Each half of a lane is the same and fills exactly 50%, so the loop has no visible join.
  const share = (sizes: number[], size: number) => (size / sizes.reduce((sum, each) => sum + each)) * 42;
  return (
    <div className="packets" aria-hidden="true">
      {lanes.map((sizes, lane) => (
        <div key={lane} className="packet-lane" style={{ animationDuration: `${14 + ((lane * 7) % 13)}s` }}>
          {[0, 1].map((copy) => sizes.map((size, i) => <i key={`${copy}-${i}`} style={{ width: `${share(sizes, size).toFixed(2)}%`, opacity: 0.35 + ((i * 3 + lane) % 5) * 0.13 }} />))}
        </div>
      ))}
      <div className="packet-bad"><i /></div>
      <div className="packet-sight"><b>Caught</b></div>
    </div>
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
    <svg viewBox="-216 -216 432 432" fill="none" aria-hidden="true" className="maze moves mx-auto h-auto w-full max-w-[40rem]">
      <g>
        <path d={walls.join("") + blocks} stroke="#F7F1FA" strokeWidth="7" strokeLinecap="round" />
        <path d={way} pathLength={1} className="maze-way moves" stroke="#FF9445" strokeWidth="9" strokeLinejoin="round" />
        <circle r="17" fill="#F47820" className="maze-heart" />
      </g>
    </svg>
  );
}
