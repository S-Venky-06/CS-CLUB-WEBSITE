"use client";

import type { PointerEvent, ReactNode } from "react";

/** Leans towards the pointer, like a card held in the hand. */
export default function Tilt({ children }: { children: ReactNode }) {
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
  return <div className="tilt" onPointerMove={lean} onPointerLeave={rest}><div className="tilt-card moves">{children}</div></div>;
}
