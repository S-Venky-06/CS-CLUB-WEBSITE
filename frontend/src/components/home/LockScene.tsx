"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as Press, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Lock, View } from "@/components/lock/engine";
import { CORE, RINGS } from "@/components/lock/shape";
import { buttonClass } from "@/components/ui/Button";
import Icon from "@/components/ui/icons";
import { moments } from "@/content/club";
import { canAnimate } from "@/lib/device";

/** The still pictures show 5.2 units, with the lock's centre 53.5% of the way down. */
const UNITS = 5.2;
const CENTRE = 0.535;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const degrees = (angle: number) => Math.round(((angle - Math.round(angle / (Math.PI * 2)) * Math.PI * 2) * 180) / Math.PI);
const names = ["Inner ring", "Middle ring", "Outer ring"];

/**
 * The first screen: a lock to open, and then a flight through its keyhole into the photo behind.
 * It starts as an ordinary picture and heading. Everything else is added once those are on screen.
 */
export default function LockScene({ children, next, stats }: { children: ReactNode; next: ReactNode; stats: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const rim = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const arrival = useRef<HTMLDivElement>(null);
  const sliders = useRef<(HTMLInputElement | null)[]>([]);
  const lock = useRef<Lock | null>(null);
  const grip = useRef<{ ring: number; offset: number; x: number; y: number; moved: boolean; at: number } | null>(null);

  const [drawn, setDrawn] = useState(false);
  const [flying, setFlying] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [scene, screen, box] = [section.current, stage.current, anchor.current];
    if (still || !scene || !screen || !box) return;

    let size = { width: 0, height: 0, x: 0, y: 0, unit: 1 };
    let view: View = { x: 0, y: 0, unit: 1, aim: 0, dive: 0 };
    let aim = Math.PI;
    let shown = { leave: -1, land: -1 };
    let stopped = false, waiting = 0, visible = true;

    const update = () => {
      const { top, height, bottom } = scene.getBoundingClientRect();
      const p = clamp(-top / Math.max(1, height - size.height));
      const dive = smooth(0.1, 0.62, p), t = clamp((p - 0.1) / 0.52);
      const last = (Math.hypot(size.width, size.height) / 2) * 1.12;
      const unit = size.unit * Math.exp(Math.log(last / (CORE * size.unit)) * t * t * (1.6 - 0.6 * t));
      const pull = smooth(0.05, 0.5, p);
      view = { x: size.x + (size.width / 2 - size.x) * pull, y: size.y + (size.height / 2 - size.y) * pull, unit, aim, dive };

      const leave = clamp((p - 0.04) * 9), land = clamp((p - 0.52) * 3.4);
      if (leave !== shown.leave) {
        [words.current, strip.current, hint.current].forEach((part) => part && (part.style.opacity = String(1 - leave)));
        if (words.current) words.current.style.transform = `translateX(${(leave * -12).toFixed(2)}vw)`;
      }
      if (land !== shown.land) arrival.current?.style.setProperty("--p", land.toFixed(3));
      shown = { leave, land };
      const radius = dive > 0 ? CORE * 1.02 * unit : 0;
      if (photo.current) {
        photo.current.style.clipPath = p >= 0.63 ? "none" : `circle(${radius.toFixed(1)}px at ${view.x.toFixed(1)}px ${view.y.toFixed(1)}px)`;
        photo.current.style.opacity = String(smooth(0.12, 0.3, p));
        const picture = photo.current.firstElementChild as HTMLElement;
        picture.style.transform = `scale(${(1.22 - 0.22 * p).toFixed(4)})`;
      }
      if (rim.current) {
        rim.current.style.transform = `translate(${view.x}px, ${view.y}px) translate(-50%, -50%) scale(${(radius / 200).toFixed(4)})`;
        rim.current.style.opacity = String(smooth(0.12, 0.24, p) * (1 - smooth(0.5, 0.63, p)));
      }
      const picture = box.firstElementChild as HTMLElement | null;
      if (picture && !lock.current) picture.style.transform = `translate(${view.x - size.x}px, ${view.y - size.y}px) scale(${Math.min(unit / size.unit, 30)})`;

      if (p > 0.07) lock.current?.open();
      visible = bottom > 0 && p < 0.66;
      lock.current?.play(visible && !document.hidden);
    };
    const measure = () => {
      const outer = screen.getBoundingClientRect(), inner = box.getBoundingClientRect();
      size = {
        width: outer.width,
        height: outer.height,
        x: inner.left - outer.left + inner.width / 2,
        y: inner.top - outer.top + inner.height * CENTRE,
        unit: inner.width / UNITS,
      };
      // The light comes out towards the club's name: beside the lock on a laptop, below it on a phone.
      if (!lock.current) aim = size.x > size.width * 0.6 ? Math.PI : -Math.PI / 2;
      update();
    };
    const look = (event: PointerEvent) =>
      lock.current?.point((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);

    async function draw() {
      if (stopped || !canvas.current || !canAnimate()) return;
      // Building the lock takes a moment on a slow phone, so the page finishes sliding in first.
      const arriving = document.getAnimations().find(({ effect }) => effect instanceof KeyframeEffect && effect.pseudoElement?.startsWith("::view-transition-new"));
      await arriving?.finished.catch(() => undefined);
      if (stopped || !canvas.current) return;
      try {
        const { createLock } = await import("@/components/lock/engine");
        if (stopped) return;
        lock.current = createLock(canvas.current, {
          view: () => view,
          onOpen: () => {
            setOpened(true);
            navigator.vibrate?.([18, 40, 70]);
          },
          onTurn: (angles) => angles.forEach((angle, i) => {
            const slider = sliders.current[i];
            if (slider) slider.value = String(degrees(angle));
          }),
        });
        setDrawn(true);
        update();
      } catch {
        // No usable graphics: the picture stays, and still opens when pressed.
      }
    }

    // The section only grows once this is running, so the page also works without it.
    const start = requestAnimationFrame(() => {
      // Someone sent to a part further down, such as /#about, stays there while the section grows above it.
      const target = document.getElementById(window.location.hash.slice(1));
      const top = target?.getBoundingClientRect().top ?? -1;
      flushSync(() => setFlying(true));
      if (target && top >= 0 && top < 200) window.scrollBy(0, target.getBoundingClientRect().top - top);
      requestAnimationFrame(measure);
    });
    if ("requestIdleCallback" in window) waiting = requestIdleCallback(() => void draw(), { timeout: 2500 });
    else waiting = setTimeout(() => void draw(), 400) as unknown as number;

    const watcher = new ResizeObserver(measure);
    watcher.observe(screen);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("pointermove", look, { passive: true });
    document.addEventListener("visibilitychange", update);
    return () => {
      stopped = true;
      cancelAnimationFrame(start);
      if ("cancelIdleCallback" in window) cancelIdleCallback(waiting);
      else clearTimeout(waiting);
      watcher.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("pointermove", look);
      document.removeEventListener("visibilitychange", update);
      lock.current?.destroy();
      lock.current = null;
    };
  }, []);

  const spot = (event: Press) => {
    const { left, top } = stage.current!.getBoundingClientRect();
    return [event.clientX - left, event.clientY - top] as const;
  };

  function grab(event: Press<HTMLDivElement>) {
    if (!lock.current) return setOpened(true);
    const [x, y] = spot(event), ring = lock.current.ringAt(x, y);
    if (ring < 0 || opened) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const slider = sliders.current[ring], now = (Number(slider?.value ?? 0) * Math.PI) / 180;
    grip.current = { ring, offset: now - lock.current.angleAt(x, y), x, y, moved: false, at: event.timeStamp };
  }

  function drag(event: Press<HTMLDivElement>) {
    if (!lock.current) return;
    const [x, y] = spot(event), held = grip.current;
    if (!held) return lock.current.hover(opened ? -1 : lock.current.ringAt(x, y));
    if (!held.moved && Math.hypot(x - held.x, y - held.y) < 5) return;
    held.moved = true;
    lock.current.turn(held.ring, lock.current.angleAt(x, y) + held.offset);
  }

  function letGo(event: Press<HTMLDivElement>) {
    const held = grip.current;
    grip.current = null;
    if (!held || !lock.current) return;
    if (held.moved) lock.current.release();
    else if (event.type === "pointerup" && event.timeStamp - held.at < 400) lock.current.solve(held.ring);
    navigator.vibrate?.(8);
  }

  function openIt() {
    if (!lock.current) return setOpened(true);
    [0, 1, 2].forEach((ring) => setTimeout(() => lock.current?.solve(ring), ring * 260));
  }

  function key(event: KeyboardEvent<HTMLInputElement>, ring: number) {
    const step = { ArrowLeft: 10, ArrowDown: -10, ArrowRight: -10, ArrowUp: 10 }[event.key];
    if (!step || !lock.current || opened) return;
    event.preventDefault();
    lock.current.turn(ring, ((Number(event.currentTarget.value) + step) * Math.PI) / 180);
    lock.current.release();
  }

  return (
    <section ref={section} data-flying={flying || undefined} data-open={opened || undefined} className="lock-scene">
      <div ref={stage} className="lock-stage">
        {/* The first screen. The photo comes after it, until scripts lay the photo behind the keyhole. */}
        <div className="lock-first">
          <div className="lock-glow" aria-hidden="true" />
          <div className="lock-layout">
            <div
              ref={anchor}
              className="lock-anchor"
              data-drawn={drawn || undefined}
              onPointerDown={grab}
              onPointerMove={drag}
              onPointerUp={letGo}
              onPointerCancel={letGo}
              onPointerLeave={() => lock.current?.hover(-1)}
            >
              <div className="lock-still">
                <Image src="/lock/closed.webp" alt="" fill loading="eager" fetchPriority="low" sizes="(min-width: 1024px) 46rem, 100vw" className={opened && !drawn ? "opacity-0" : ""} />
                {opened && !drawn && (
                  <>
                    <Image src="/lock/open.webp" alt="" fill sizes="46rem" className="unlock-open max-lg:hidden" />
                    <Image src="/lock/open-down.webp" alt="" fill sizes="100vw" className="unlock-open lg:hidden" />
                  </>
                )}
              </div>
              {RINGS.map((_, ring) => (
                <input
                  key={ring}
                  ref={(element) => { sliders.current[ring] = element; }}
                  type="range"
                  min={-180}
                  max={180}
                  defaultValue={90}
                  aria-label={`${names[ring]}, degrees from open`}
                  className="lock-slider"
                  hidden={!drawn || opened}
                  onFocus={() => lock.current?.hover(ring)}
                  onBlur={() => lock.current?.hover(-1)}
                  onKeyDown={(event) => key(event, ring)}
                  onChange={() => undefined}
                />
              ))}
            </div>

            <div ref={words} className="lock-words">
              <p className="lock-badge">
                <Icon name="terminal" className="size-4 text-orange" />
                <span className="font-bold text-orange">$</span>
                <span role="status">{opened ? "Access granted" : "Defending the Digital Frontier"}</span>
                <span className="lock-caret" />
              </p>
              <h1 className="lock-title">
                <span className="block">CYBERSECURITY</span>
                <span className="gradient-text block">CLUB OF GCET</span>
              </h1>
              <p className="lock-tagline"><span>Learn • Secure • Innovate</span></p>
              <p className="lock-about">
                A student-driven community at GCET dedicated to fostering cybersecurity excellence through hands-on
                workshops, CTF competitions, and collaborative research in digital defense.
              </p>
              <div className="lock-actions flex gap-3 sm:gap-4 max-[24rem]:gap-2">
                <Link href="/events" className={buttonClass("main", "large", "group flex-1 whitespace-nowrap uppercase tracking-wide max-sm:min-h-12 max-sm:px-3 max-sm:text-sm max-[24rem]:gap-1 max-[24rem]:text-xs sm:flex-none sm:text-base")}>
                  Explore events <Icon name="arrow-right" className="size-5 transition-transform group-hover:translate-x-1" />
                </Link>
                <a href="#about" className={buttonClass("quiet", "large", "flex-1 whitespace-nowrap uppercase tracking-wide max-sm:min-h-12 max-sm:px-3 max-sm:text-sm max-[24rem]:gap-1 max-[24rem]:text-xs sm:flex-none sm:text-base")}>Learn more</a>
              </div>
              {stats}
            </div>
          </div>

          <p ref={hint} className="lock-hint">
            {opened ? (
              <span>Keep scrolling to go through the keyhole</span>
            ) : (
              <button type="button" onClick={openIt}>Turn the rings to break the lock, or <span>open it for me</span></button>
            )}
          </p>

          <canvas ref={canvas} aria-hidden="true" className="lock-canvas" data-drawn={drawn || undefined} />
          <div ref={strip} className="lock-strip">{children}</div>
        </div>
        <div ref={rim} className="lock-rim" aria-hidden="true" />

        <div ref={photo} className="lock-photo">
          <Image src={moments[0].src} alt={moments[0].alt} fill sizes="(max-aspect-ratio: 3/2) 150svh, 100vw" className="object-cover" />
          <div ref={arrival} className="lock-photo-words">{next}</div>
        </div>
      </div>
    </section>
  );
}
