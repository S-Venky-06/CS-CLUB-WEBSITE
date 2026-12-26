"use client";

import { useSyncExternalStore } from "react";
import { formatShortDayTime } from "@/lib/events";

const subscribe = (notify: () => void) => {
  const timer = setInterval(notify, 1000);
  return () => clearInterval(timer);
};
const second = () => Math.floor(Date.now() / 1000);

/**
 * Time left to register. The server leaves it blank, since a ready-made page can be a minute old.
 * An event stays open until an admin marks it finished, so past the closing date it simply says so.
 */
export default function Countdown({ until }: { until: string }) {
  const now = useSyncExternalStore(subscribe, second, () => null);
  const left = now === null ? null : Math.floor(Date.parse(until) / 1000) - now;
  if (left !== null && !(left > 0)) return <p className="font-semibold text-ok">Registration is still open.</p>;

  const parts = [
    { label: "days", value: left === null ? null : Math.floor(left / 86400) },
    { label: "hours", value: left === null ? null : Math.floor(left / 3600) % 24 },
    { label: "minutes", value: left === null ? null : Math.floor(left / 60) % 60 },
    { label: "seconds", value: left === null ? null : left % 60 },
  ];
  return (
    <>
      <p className="mb-3 text-haze">Registration closes {formatShortDayTime(until)}</p>
      <div role="timer" aria-label="Time left to register" className="grid max-w-lg grid-cols-4 gap-2 sm:gap-3.5">
        {parts.map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-rule bg-ink/70 px-1 py-3 text-center sm:py-4">
            <div className="gradient-number font-heading text-[clamp(1.9rem,5vw,3.25rem)] font-bold leading-none tabular-nums">{value === null ? "--" : String(value).padStart(2, "0")}</div>
            <div className="mt-1.5 text-[0.6875rem] font-semibold uppercase text-haze sm:text-xs sm:tracking-wider">{label}</div>
          </div>
        ))}
      </div>
    </>
  );
}
