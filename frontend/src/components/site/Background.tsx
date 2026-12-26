"use client";

import { useEffect, useRef } from "react";
import { canAnimate } from "@/lib/device";

const REACH = 170;
const COLOURS = ["#7B459B", "#C24A96", "#9C2C78"];

/**
 * The network behind every public page: points that drift, join up when they're close and lean
 * towards the mouse. The dots and glows underneath are plain CSS, so the page never waits for this.
 */
export default function Background() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current, pen = canvas?.getContext("2d");
    if (!canvas || !pen || !canAnimate()) return;
    let points: { x: number; y: number; vx: number; vy: number; size: number; colour: string }[] = [];
    let width = 0, height = 0, frame = 0, last = 0, mouseX = -999, mouseY = -999;

    const resize = () => {
      // Phones resize the page whenever their address bar moves. Only a new width matters.
      if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 160) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const count = Math.min(width < 768 ? 26 : 72, Math.round((width * height) / 17000));
      points = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width, y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7,
        size: 0.8 + Math.random() * 1.4, colour: COLOURS[i % 3],
      }));
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      // Slow drifting looks the same at 30 frames a second, for half the work.
      if (time - last < 30) return;
      last = time;
      pen.clearRect(0, 0, width, height);
      pen.lineWidth = 1;
      for (let i = 0; i < points.length; i++) {
        const p = points[i], mx = mouseX - p.x, my = mouseY - p.y, near = Math.hypot(mx, my);
        const pull = near < 180 ? (1 - near / 180) * 0.9 : 0;
        p.x = (p.x + p.vx + (mx / (near || 1)) * pull + width) % width;
        p.y = (p.y + p.vy + (my / (near || 1)) * pull + height) % height;
        pen.globalAlpha = 0.65;
        pen.fillStyle = pen.strokeStyle = p.colour;
        pen.beginPath();
        pen.arc(p.x, p.y, p.size + pull * 2, 0, 7);
        pen.fill();
        for (let j = i + 1; j < points.length; j++) {
          const dx = p.x - points[j].x, dy = p.y - points[j].y, d = dx * dx + dy * dy;
          if (d > REACH * REACH) continue;
          pen.globalAlpha = (1 - Math.sqrt(d) / REACH) * 0.32;
          pen.beginPath();
          pen.moveTo(p.x, p.y);
          pen.lineTo(points[j].x, points[j].y);
          pen.stroke();
        }
      }
    };

    const play = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(draw);
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      mouseX = event.clientX;
      mouseY = event.clientY;
    };
    const start = setTimeout(() => {
      resize();
      play();
    }, 900);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", follow, { passive: true });
    document.addEventListener("visibilitychange", play);
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", follow);
      document.removeEventListener("visibilitychange", play);
    };
  }, []);

  return <div className="backdrop" aria-hidden="true"><canvas ref={ref} /></div>;
}
