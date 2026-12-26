import Link from "next/link";
import EventScene from "@/components/home/EventScene";
import LockScene from "@/components/home/LockScene";
import People from "@/components/home/People";
import PhotoStrip from "@/components/home/PhotoStrip";
import Programmes from "@/components/home/Programmes";
import Purpose from "@/components/home/Purpose";
import TeamDdmm from "@/components/home/TeamDdmm";
import { buttonClass } from "@/components/ui/Button";
import { programmes } from "@/content/club";
import { memberCount } from "@/content/members";
import { closedReason, formatDay } from "@/lib/events";
import { getOpenEvent } from "@/lib/site-data";
import "../home.css";

const stats = [
  { value: memberCount, label: "Members", href: "/members" },
  { value: programmes.length, label: "Major events", href: "/events" },
];

export default async function HomePage() {
  const event = await getOpenEvent();
  const open = event && !closedReason(event, null) ? event : null;
  const button = buttonClass("main", "normal", "shrink-0 sm:min-h-13 sm:px-7 sm:text-lg");

  return (
    <div className="overflow-x-clip">
      <LockScene
        stats={
          <div className="lock-stats">
            {stats.map((stat) => (
              <Link key={stat.label} href={stat.href} className="group text-center">
                <span className="gradient-number font-heading block text-4xl font-bold">{stat.value}</span>
                <span className="text-xs font-semibold uppercase tracking-widest text-haze group-hover:text-paper">{stat.label}</span>
              </Link>
            ))}
          </div>
        }
        next={
          <>
            <h2 className="lock-title-next">Learn to break it. <span className="gradient-text block">Then learn to defend it.</span></h2>
            <p className="mt-5 max-w-[36rem] text-lg sm:text-2xl">Workshops, capture-the-flag contests and Cyber Congress, in rooms like this one.</p>
          </>
        }
      >
        {open ? (
          <>
            <p className="min-w-0">
              <span className="flex items-center gap-2.5">
                <span className="live-dot shrink-0 text-orange" />
                <strong className="font-heading truncate text-lg leading-tight sm:text-2xl">{open.title}</strong>
              </span>
              <span className="block truncate text-sm text-haze sm:text-base">{formatDay(open.date)}, {open.placesLeft} <span className="max-sm:hidden">of {open.capacity} </span>places left</span>
            </p>
            <Link href="/events" className={button}>Register</Link>
          </>
        ) : (
          <>
            <p className="min-w-0 text-haze">No event is open right now.</p>
            <Link href="/events" className={button}>See our events</Link>
          </>
        )}
      </LockScene>
      {open && <EventScene event={open} />}
      <Programmes />
      <PhotoStrip />
      <People />
      <TeamDdmm />
      <Purpose />
    </div>
  );
}
