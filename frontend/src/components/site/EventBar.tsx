"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Shown on pages that don't already talk about the open event. */
export default function EventBar({ title }: { title: string }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/events") return null;
  return (
    <div className="border-b border-orange/30 bg-orange/10">
      <p className="page flex items-center justify-between gap-4 py-2.5">
        <span className="flex min-w-0 items-center gap-2.5"><span className="live-dot shrink-0 text-orange" /><span className="truncate"><span className="max-sm:sr-only">Registration is open for </span>{title}</span></span>
        <Link href="/events" className="shrink-0 font-bold text-orange-bright underline underline-offset-4">Register</Link>
      </p>
    </div>
  );
}
