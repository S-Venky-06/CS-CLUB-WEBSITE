"use client";

import type { PointerEvent, ReactNode } from "react";

/** Leans towards the pointer, like a card held in the hand. `flat` starts straight and lights up under the pointer. */
export default function Tilt({ children, flat }: { children: ReactNode; flat?: boolean }) {
  function lean(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--tx", ((event.clientX - left) / width - 0.5).toFixed(3));
    event.currentTarget.style.setProperty("--ty", ((event.clientY - top) / height - 0.5).toFixed(3));
  }
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty("--tx", "0");
    event.currentTarget.style.setProperty("--ty", "0");
  };
  return (
    <div className={`tilt ${flat ? "tilt-flat" : ""}`} onPointerMove={lean} onPointerLeave={rest}>
      <div className={`tilt-card ${flat ? "" : "moves"}`}>{children}</div>
    </div>
  );
}
