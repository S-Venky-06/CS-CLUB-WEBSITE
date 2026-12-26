import Image from "next/image";
import Link from "next/link";
import { eventPosters } from "@/content/club";
import { formatDay, formatPrice, formatShortDayTime, type OpenEvent } from "@/lib/events";
import Countdown from "./Countdown";
import ScrollProgress from "./ScrollProgress";
import Tilt from "./Tilt";

export default function EventScene({ event }: { event: OpenEvent }) {
  const poster = eventPosters[event.eventId];
  return (
    <ScrollProgress className="scene-event relative z-10 overflow-clip bg-orange text-ink">
      <div className="wide grid items-center gap-x-12 gap-y-12 py-20 sm:py-28 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0">
          <h2 className="stretch-in moves max-w-[14ch] break-words text-[clamp(3rem,10.5vw,9.5rem)] font-black leading-[0.86] tracking-[-0.035em]">{event.title}</h2>
          <p className="mt-8 text-xl font-semibold sm:text-2xl">
            {formatDay(event.date)}{event.location && `, ${event.location}`}. {formatPrice(event)}.
          </p>
          <div className="mt-10">
            <p className="mb-3 text-lg font-semibold">Registration closes {formatShortDayTime(event.deadline)}</p>
            <Countdown until={event.deadline} />
          </div>
          <Link href="/events" className="press mt-10 inline-flex min-h-16 items-center rounded-full bg-ink px-9 text-xl font-bold text-paper">See details and register</Link>
        </div>
        <div className="flex flex-col items-center gap-8">
          {poster ? (
            <Tilt><Image src={poster} alt={`Poster for ${event.title}`} width={724} height={1024} sizes="(min-width: 1024px) 26rem, 80vw" className="h-auto w-full max-w-sm rounded-lg" /></Tilt>
          ) : (
            <Places left={event.placesLeft} of={event.capacity} />
          )}
          {poster && <p className="text-xl font-bold">{event.placesLeft} of {event.capacity} places left</p>}
        </div>
      </div>
    </ScrollProgress>
  );
}

/** One mark for each place, up to 120. The solid ones are taken. */
function Places({ left, of }: { left: number; of: number }) {
  const marks = Math.min(120, Math.max(1, of)), taken = Math.round((1 - left / Math.max(1, of)) * marks);
  return (
    <div className="relative w-full max-w-[30rem]">
      <svg viewBox="-110 -110 220 220" aria-hidden="true" className="dial moves h-auto w-full">
        {Array.from({ length: marks }, (_, i) => (
          <line key={i} x1="0" x2="0" y1="-76" y2={i < taken ? "-106" : "-92"} transform={`rotate(${((i * 360) / marks).toFixed(2)})`} stroke="currentColor" strokeWidth={Math.min(6, 300 / marks)} opacity={i < taken ? 1 : 0.35} />
        ))}
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center">
        <span className="text-[clamp(4.5rem,12vw,8rem)] font-black leading-[0.85] tracking-tight">{left}</span>
        <span className="mt-2 text-xl font-bold">of {of} places left</span>
      </p>
    </div>
  );
}
