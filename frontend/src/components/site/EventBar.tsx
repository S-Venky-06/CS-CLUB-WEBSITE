"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Shown on pages that don't already talk about the open event. */
export default function EventBar({ title }: { title: string }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/events") return null;
  return (
    <div className="bg-violet">
      <p className="page flex items-baseline justify-between gap-4 py-2.5">
        <span className="min-w-0 truncate">Registration is open for {title}</span>
        <Link href="/events" className="shrink-0 font-semibold underline underline-offset-4">Register</Link>
      </p>
    </div>
  );
}
