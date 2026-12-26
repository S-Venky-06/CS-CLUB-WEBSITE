"use client";

import { useRef, useState, type PointerEvent } from "react";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const STEP = 360 / 26;
const MESSAGE = "rnpe{efcy_esp_ctyrd}";

const shiftBack = (text: string, by: number) =>
  text.replace(/[a-z]/g, (letter) => String.fromCharCode(((letter.charCodeAt(0) - 97 - by + 26) % 26) + 97));

/** The home page's lock as a cipher: the outer ring has the locked letters, the inner ring the real ones. */
export default function CipherRings() {
  const [shift, setShift] = useState(0);
  const dial = useRef<SVGSVGElement>(null);
  const held = useRef<{ angle: number; shift: number } | null>(null);

  function angleOf(event: PointerEvent) {
    const { left, top, width, height } = dial.current!.getBoundingClientRect();
    return (Math.atan2(event.clientY - top - height / 2, event.clientX - left - width / 2) * 180) / Math.PI;
  }
  function grab(event: PointerEvent<SVGGElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { angle: angleOf(event), shift };
  }
  function turn(event: PointerEvent) {
    if (!held.current) return;
    const steps = Math.round((angleOf(event) - held.current.angle) / STEP);
    setShift((((held.current.shift + steps) % 26) + 26) % 26);
  }
  const drop = () => { held.current = null; };

  return (
    <div className="mt-6 grid items-center gap-x-8 gap-y-6 md:grid-cols-[17rem_1fr]">
      <svg ref={dial} viewBox="-130 -130 260 260" className="mx-auto w-full max-w-68 select-none" aria-hidden="true">
        <defs>
          <linearGradient id="ring-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8E7FA3" /><stop offset="0.35" stopColor="#D9CFE6" /><stop offset="0.6" stopColor="#6E5B86" /><stop offset="1" stopColor="#B9A9CC" />
          </linearGradient>
          <radialGradient id="ring-core"><stop offset="0" stopColor="#FFE08A" /><stop offset="0.5" stopColor="#FFA24A" /><stop offset="1" stopColor="#F47820" /></radialGradient>
        </defs>
        <circle r="126" fill="#150F1F" stroke="#7A1D5C" strokeWidth="4" />
        <circle r="107" fill="none" stroke="url(#ring-metal)" strokeWidth="26" />
        <Ring radius={107} />
        <g onPointerDown={grab} onPointerMove={turn} onPointerUp={drop} onPointerCancel={drop} className="cursor-grab touch-none active:cursor-grabbing" style={{ transform: `rotate(${shift * STEP}deg)`, transition: "transform 0.15s ease-out" }}>
          <circle r="90" fill="#0A0710" />
          <circle r="75" fill="none" stroke="url(#ring-metal)" strokeWidth="26" />
          <Ring radius={75} />
          <circle r="60" fill="#0A0710" />
          <circle r="27" fill="url(#ring-core)" />
        </g>
        <path d="M-9 -129h18l-9 13z" fill="#F47820" />
      </svg>
      <div className="min-w-0 space-y-4">
        <p className="text-base">Locked<span className="block break-all font-mono text-lg font-semibold text-paper">{MESSAGE}</span></p>
        <p className="text-base">With this turn it reads<output className="block break-all font-mono text-lg font-semibold text-orange-bright">{shiftBack(MESSAGE, shift)}</output></p>
        <label className="block text-base">
          Turn the inner ring: {shift} {shift === 1 ? "place" : "places"}
          <input type="range" min={0} max={25} value={shift} onChange={(event) => setShift(Number(event.target.value))} className="mt-2 h-11 w-full cursor-pointer accent-orange" />
        </label>
      </div>
    </div>
  );
}

function Ring({ radius }: { radius: number }) {
  return LETTERS.split("").map((letter, i) => (
    <text key={letter} transform={`rotate(${(i * STEP).toFixed(2)}) translate(0 ${-radius})`} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill="#150F1F">{letter}</text>
  ));
}
