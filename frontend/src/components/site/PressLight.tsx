"use client";

import { useEffect } from "react";

/** Light spreads through a button from where it was pressed. Works for every button and link made with `buttonClass`. */
export default function PressLight() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function spread(target: EventTarget | null, at?: { clientX: number; clientY: number }) {
      const button = target instanceof Element ? target.closest<HTMLElement>(".press:not(:disabled)") : null;
      if (!button) return;
      const box = button.getBoundingClientRect();
      const x = at ? at.clientX - box.left : box.width / 2, y = at ? at.clientY - box.top : box.height / 2;
      const size = 2 * Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
      const light = document.createElement("span");
      light.className = "press-light";
      light.setAttribute("aria-hidden", "true");
      Object.assign(light.style, { left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px` });
      light.addEventListener("animationend", () => light.remove());
      button.append(light);
    }
    const onPointer = (event: PointerEvent) => event.button === 0 && spread(event.target, event);
    // Enter and Space press a button without a pointer.
    const onClick = (event: MouseEvent) => event.detail === 0 && spread(event.target);

    document.addEventListener("pointerdown", onPointer, { passive: true });
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
