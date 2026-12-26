"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  id?: string;
}

const sections = new Map<HTMLElement, { at: string; parts: NodeListOf<HTMLElement> }>();
let frame = 0;

/** Reads every position first and only then writes, so the browser lays the page out once per frame. */
function measure() {
  frame = 0;
  const screen = window.innerHeight;
  const changes: [HTMLElement, string][] = [];
  sections.forEach(({ at }, element) => {
    const { top, height } = element.getBoundingClientRect();
    if (top > screen * 1.5 || top + height < -screen) return;
    const travel = Math.min(screen, screen / 2 + height / 2);
    const now = Math.max(0, Math.min(1, (screen - top) / travel)).toFixed(3);
    if (now !== at) changes.push([element, now]);
  });
  changes.forEach(([element, now]) => {
    const section = sections.get(element)!;
    section.at = now;
    section.parts.forEach((part) => part.style.setProperty("--p", now));
  });
}
const ask = () => { frame ||= requestAnimationFrame(measure); };

function follow(element: HTMLElement) {
  if (sections.size === 0) {
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
  }
  sections.set(element, { at: "", parts: element.querySelectorAll(".moves") });
  ask();
  return () => {
    sections.delete(element);
    if (sections.size > 0) return;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", ask);
    window.removeEventListener("resize", ask);
  };
}

/**
 * Tells every part marked `moves` how far its section has travelled through the screen, as `--p`
 * from 0 (just entering at the bottom) to 1 (its middle has reached the middle). Without scripts,
 * or with reduced motion, `--p` stays at 1 and the section is simply finished. Only the marked
 * parts are touched, because restyling a whole section on every frame is too slow for old phones.
 */
export default function ScrollProgress({ children, className, as: Tag = "section", id }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ref.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) return follow(ref.current);
  }, []);

  return <Tag ref={ref} id={id} className={className}>{children}</Tag>;
}
