import Link from "next/link";
import Ending from "@/components/home/Ending";
import EventScene from "@/components/home/EventScene";
import LockScene from "@/components/home/LockScene";
import People from "@/components/home/People";
import PhotoStrip from "@/components/home/PhotoStrip";
import Programmes from "@/components/home/Programmes";
import TeamDdmm from "@/components/home/TeamDdmm";
import { closedReason, formatDay } from "@/lib/events";
import { getOpenEvent } from "@/lib/site-data";
import "../home.css";

export default async function HomePage() {
  const event = await getOpenEvent();
  const open = event && !closedReason(event, null) ? event : null;

  return (
    <div className="home">
      <LockScene
        next={
          <>
            <h2 className="lock-title-next">Then learn to defend it.</h2>
            <p className="mt-6 max-w-[36rem] text-lg sm:text-2xl">Workshops, capture-the-flag contests and Cyber Congress, in rooms like this one.</p>
          </>
        }
      >
        {open ? (
          <>
            <p className="min-w-0">
              <strong className="block truncate text-lg leading-tight sm:text-2xl">{open.title}</strong>
              <span className="text-sm sm:text-base">{formatDay(open.date)}. {open.placesLeft} of {open.capacity} places left.</span>
            </p>
            <Link href="/events" className="press inline-flex min-h-12 shrink-0 items-center rounded-full bg-orange px-6 text-lg font-bold text-ink hover:bg-orange-bright sm:min-h-14 sm:px-8">Register</Link>
          </>
        ) : (
          <>
            <p className="min-w-0 text-haze">No event is open right now.</p>
            <Link href="/events" className="press inline-flex min-h-12 shrink-0 items-center rounded-full bg-orange px-6 text-lg font-bold text-ink hover:bg-orange-bright sm:min-h-14 sm:px-8">See our events</Link>
          </>
        )}
      </LockScene>
      {open && <EventScene event={open} />}
      <Programmes />
      <PhotoStrip />
      <People />
      <TeamDdmm />
      <Ending />
    </div>
  );
}
