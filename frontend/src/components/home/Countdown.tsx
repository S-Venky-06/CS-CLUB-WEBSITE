"use client";

import { useSyncExternalStore } from "react";

const subscribe = (notify: () => void) => {
  const timer = setInterval(notify, 1000);
  return () => clearInterval(timer);
};
const second = () => Math.floor(Date.now() / 1000);

/** Time left to register. The server leaves it blank, since a ready-made page can be a minute old. */
export default function Countdown({ until }: { until: string }) {
  const now = useSyncExternalStore(subscribe, second, () => null);
  const left = now === null ? null : Math.max(0, Math.floor(Date.parse(until) / 1000) - now);
  const parts = [
    { label: "days", value: left === null ? null : Math.floor(left / 86400) },
    { label: "hours", value: left === null ? null : Math.floor(left / 3600) % 24 },
    { label: "minutes", value: left === null ? null : Math.floor(left / 60) % 60 },
    { label: "seconds", value: left === null ? null : left % 60 },
  ];
  return (
    <div role="timer" aria-label="Time left to register" className="flex gap-x-5 sm:gap-x-8">
      {parts.map(({ label, value }) => (
        <div key={label}>
          <div className="text-[clamp(2.4rem,7vw,5.25rem)] font-black leading-none tabular-nums font-stretch-100%">{value === null ? "--" : String(value).padStart(2, "0")}</div>
          <div className="mt-1 font-semibold">{label}</div>
        </div>
      ))}
    </div>
  );
}
