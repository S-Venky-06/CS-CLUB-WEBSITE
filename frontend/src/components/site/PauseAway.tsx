"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Everything that keeps moving on its own. */
const MOVING = ".gradient-text, .live-dot, .lock-words, .packets, .faces, .glitch";

/** Stops endless animations while they're off the screen. Browsers keep running them otherwise, which slows scrolling. */
export default function PauseAway() {
  const pathname = usePathname();

  useEffect(() => {
    const watcher = new IntersectionObserver((seen) => {
      seen.forEach(({ target, isIntersecting }) => target.classList.toggle("away", !isIntersecting));
    }, { rootMargin: "10%" });
    document.querySelectorAll(MOVING).forEach((element) => watcher.observe(element));
    return () => watcher.disconnect();
  }, [pathname]);

  return null;
}
