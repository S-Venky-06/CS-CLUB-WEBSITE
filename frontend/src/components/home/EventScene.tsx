import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import Icon from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { eventPosters } from "@/content/club";
import { formatDay, formatPrice, formatShortDayTime, type OpenEvent } from "@/lib/events";
import Countdown from "./Countdown";
import Places from "./Places";
import ScrollProgress from "./ScrollProgress";
import Tilt from "./Tilt";

export default function EventScene({ event }: { event: OpenEvent }) {
  const poster = eventPosters[event.eventId];
  return (
    <ScrollProgress className="page relative py-20 sm:py-28">
      <SectionHeading label="Registration open" title="Featured" accent="Event" />
      <div className="isolate mt-12 sm:mt-16">
        <article className="glass-prominent glass-halo grid items-center gap-x-10 gap-y-12 p-6 sm:p-10 lg:grid-cols-[1.5fr_1fr] lg:p-14">
          <div className="min-w-0">
            <p className="chip"><span className="live-dot" />Live event</p>
            <h3 className="stretch-in moves mt-6 break-words text-[clamp(2.4rem,6.6vw,5rem)] leading-[0.98] tracking-tight">{event.title}</h3>
            <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-lg font-medium text-[#E58CC6]">
              <li className="flex items-center gap-2"><Icon name="calendar" className="size-5" />{formatDay(event.date)}</li>
              {event.location && <li className="flex items-center gap-2"><Icon name="map-pin" className="size-5" />{event.location}</li>}
              <li className="flex items-center gap-2"><Icon name="ticket" className="size-5" />{formatPrice(event)}</li>
            </ul>
            <p className="mb-3 mt-9 text-haze">Registration closes {formatShortDayTime(event.deadline)}</p>
            <Countdown until={event.deadline} />
            <Link href="/events" className={buttonClass("main", "large", "group mt-9 w-full sm:w-auto sm:min-h-15 sm:text-xl")}>
              Register now <Icon name="arrow-right" className="size-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="flex flex-col items-center gap-6">
            {poster ? (
              <>
                <Tilt><Image src={poster} alt={`Poster for ${event.title}`} width={724} height={1024} sizes="(min-width: 1024px) 24rem, 80vw" className="h-auto w-full rounded-xl" /></Tilt>
                <p className="text-lg font-bold">{event.placesLeft} of {event.capacity} places left</p>
              </>
            ) : (
              <Places left={event.placesLeft} of={event.capacity} />
            )}
          </div>
        </article>
      </div>
    </ScrollProgress>
  );
}
