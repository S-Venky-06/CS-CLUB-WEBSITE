"use client";

/** Traffic streaming past. One packet is caught, checked and dropped, again and again. Runs in the browser so the page's data doesn't list every packet twice. */
export default function Packets() {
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
