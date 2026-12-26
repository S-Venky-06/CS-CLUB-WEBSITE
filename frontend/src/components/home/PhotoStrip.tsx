"use client";

import Image from "next/image";
import { useRef, type PointerEvent } from "react";
import SectionHeading from "@/components/ui/SectionHeading";
import { moments } from "@/content/club";

/** Scrolls sideways like any strip on a phone. With a mouse it can also be dragged. */
export default function PhotoStrip() {
  const strip = useRef<HTMLUListElement>(null);
  const from = useRef<{ x: number; left: number } | null>(null);

  function grab(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || !strip.current) return;
    from.current = { x: event.clientX, left: strip.current.scrollLeft };
    strip.current.setPointerCapture(event.pointerId);
    strip.current.dataset.held = "";
  }
  function pull(event: PointerEvent) {
    if (from.current && strip.current) strip.current.scrollLeft = from.current.left - (event.clientX - from.current.x);
  }
  function drop() {
    from.current = null;
    delete strip.current?.dataset.held;
  }

  return (
    <section className="py-20 sm:py-28">
      <SectionHeading label="Live moments" title="Inside Our" accent="Events" className="px-4" />
      <ul ref={strip} tabIndex={0} aria-label="Event photos" className="photo-strip mt-12" onPointerDown={grab} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop}>
        {moments.slice(1).map((photo, i) => (
          <li key={photo.src} className={i % 2 ? "photo-short" : ""}>
            <figure className="glass-card glass-line p-3 sm:p-4">
              <Image src={photo.src} alt="" width={1600} height={1067} draggable={false} sizes="(min-width: 1024px) 60rem, 85vw" />
              <figcaption>{photo.alt}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
