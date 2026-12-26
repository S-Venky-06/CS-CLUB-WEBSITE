"use client";

/// <reference types="react/canary" />
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, ViewTransition, type ReactNode } from "react";

const slide = { forward: "page-forward", back: "page-back", default: "page-rise" };

/** Where the Back or Forward button is going. React often changes those pages at once, without a transition. */
let steppedTo = "";
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (event) => {
    // Some phones already animate the swipe back themselves.
    steppedTo = event.hasUAVisualTransition ? "" : window.location.pathname;
  });
}

/**
 * Moves the old page out and the new one in. The menu says which way (see `direction`); any other
 * link rises. Browsers without view transitions simply change the page.
 */
export default function PageTransition({ children, className, quick = false }: { children: ReactNode; className?: string; quick?: boolean }) {
  const motion = quick ? "page-quick" : slide;
  const pathname = usePathname();
  const page = useRef<HTMLDivElement>(null);
  const step = useRef<Animation>(undefined);

  useLayoutEffect(() => {
    const stepped = steppedTo === pathname;
    steppedTo = "";
    if (!stepped || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    step.current = page.current?.animate({ opacity: [0, 1], translate: ["0 1.5rem", "0 0"] }, { duration: quick ? 250 : 450, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
  }, [pathname, quick]);

  return (
    <ViewTransition key={pathname} enter={motion} exit={motion} default="none" onEnter={() => step.current?.cancel()}>
      <div ref={page} className={className}>{children}</div>
    </ViewTransition>
  );
}

/** Pages slide the same way as the glow in the menu: right for a later link, left for an earlier one. */
export function direction(menu: { href: string }[], from: string, href: string) {
  const at = (path: string) => menu.findIndex((link) => link.href === path);
  const here = at(from), there = at(href.split("#")[0]);
  return here < 0 || there < 0 || here === there ? undefined : [there > here ? "forward" : "back"];
}
