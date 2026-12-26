import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import RegisterPanel from "@/components/events/RegisterPanel";
import Countdown from "@/components/home/Countdown";
import Places from "@/components/home/Places";
import ScrollProgress from "@/components/home/ScrollProgress";
import Icon, { type IconName } from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { contact, eventPosters, programmes, socials } from "@/content/club";
import { closedReason, formatDay, formatDayTime, formatPrice, formatShortDayTime, splitNote, teamLabel, type ClubEvent, type OpenEvent } from "@/lib/events";
import { getOpenEvent, getPastEvents } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Events",
  description: "Register for the next event, and see what the Cybersecurity Club of GCET has run before: Cyber Congress, Chakravyuh and Shastra.",
};

const programmeIcons: IconName[] = ["shield", "flag", "sparkles"];

export default async function EventsPage() {
  const [event, past] = await Promise.all([getOpenEvent(), getPastEvents()]);

  return (
    <div className="page py-16 sm:py-20">
      {event ? (
        <>
          <SectionHeading as="h1" label="Upcoming event" title="Featured" accent="Event">
            Don&apos;t miss our next flagship event, an opportunity to learn, compete, and connect with fellow
            cybersecurity enthusiasts.
          </SectionHeading>
          <Featured event={event} />
        </>
      ) : (
        <NothingOpen failed={event !== null} />
      )}

      {past.length > 0 && (
        <section className="mt-28 sm:mt-36">
          <SectionHeading label="Memories" title="Previous" accent="Events">
            A glimpse into our events, workshops, and the vibrant community that makes it all happen.
          </SectionHeading>
          <ul className="mt-12 grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((item) => <li key={item.eventId}><Past event={item} /></li>)}
          </ul>
        </section>
      )}

      <section className="mt-28 sm:mt-36">
        <SectionHeading label="Signature events" title="Events We're" accent="Known For" />
        <ul className="mt-12 grid gap-6 md:grid-cols-3 lg:gap-8">
          {programmes.map((item, i) => (
            <li key={item.name} className="glass-card glass-line glass-lift p-7 lg:p-8">
              <span className="grid size-14 place-items-center rounded-full border border-orange/40 bg-orange/15 text-orange-bright"><Icon name={programmeIcons[i]} className="size-6" /></span>
              <h3 className="mt-6 text-2xl">{item.name}</h3>
              <p className="mt-3 font-semibold">{item.summary}</p>
              <p className="mt-2 text-haze">{item.detail}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function NothingOpen({ failed }: { failed: boolean }) {
  return (
    <>
      {failed ? (
        <SectionHeading as="h1" label="Events" title="We Couldn't Load the" accent="Current Event">
          Refresh this page in a minute, or write to {contact.email}.
        </SectionHeading>
      ) : (
        <SectionHeading as="h1" label="Events" title="Nothing Is Open for Registration" accent="Yet">
          We announce new events here and on{" "}
          <a href={socials[0].href} target="_blank" rel="noopener noreferrer" className="text-paper underline underline-offset-4">Instagram</a>.
          Until then, here&apos;s what we&apos;ve run.
        </SectionHeading>
      )}
      <div className="text-center"><RegisterPanel event={null} /></div>
    </>
  );
}

function Featured({ event }: { event: OpenEvent }) {
  const { text, note } = splitNote(event.description);
  const poster = eventPosters[event.eventId];
  const open = !closedReason(event, null);

  return (
    <ScrollProgress as="div" className="isolate mt-12 sm:mt-16">
      <article className="glass-prominent glass-halo grid lg:grid-cols-[1fr_1.45fr]">
        <div className="relative flex flex-col items-center justify-center gap-8 border-b border-pink/25 p-6 pt-20 sm:p-10 sm:pt-20 lg:border-b-0 lg:border-r">
          <p className="chip absolute left-5 top-5">{open && <span className="live-dot" />}{open ? "Live event" : "Registration closed"}</p>
          {poster && (
            <Image src={poster} alt={`Poster for ${event.title}`} width={724} height={1024} loading="eager" fetchPriority="low" sizes="(min-width: 1024px) 24rem, 85vw" className="h-auto w-full max-w-sm rounded-xl shadow-[0_1.5rem_3rem_rgb(0_0_0/0.5)]" />
          )}
          <Places left={event.placesLeft} of={event.capacity} className={poster ? "max-w-52" : "max-w-72 lg:max-w-88"} />
        </div>

        <div className="min-w-0 p-6 sm:p-10 lg:p-12">
          <h2 className="break-words text-[clamp(2.1rem,1.4rem+3vw,3.75rem)] leading-[1.03] tracking-tight">{event.title}</h2>
          <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <Fact icon="calendar" label="When">{formatDayTime(event.date)}</Fact>
            <Fact icon="map-pin" label="Where">{event.location || "To be announced"}</Fact>
            <Fact icon="ticket" label="Price">{formatPrice(event)}</Fact>
            <Fact icon="users" label="Team size">
              {teamLabel(event)}
              {event.teamMax > 1 && <span className="block text-sm font-normal text-haze">A team takes one place.</span>}
            </Fact>
          </dl>

          <p className="mt-8 whitespace-pre-line text-lg text-haze">{text}</p>
          {note && <p className="mt-5 rounded-xl border border-orange/40 bg-orange/10 px-4 py-3"><strong className="text-orange-bright">Please note:</strong> {note}</p>}

          <div className="mt-8 border-t border-rule pt-7">
            <p className="mb-3 text-haze">Registration closes {formatShortDayTime(event.deadline)}</p>
            {open && <Countdown until={event.deadline} />}
            <div className="mt-7"><RegisterPanel event={event} /></div>
          </div>
        </div>
      </article>
    </ScrollProgress>
  );
}

function Fact({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3.5">
      <span className="icon-tile text-orange-bright!"><Icon name={icon} className="size-5" /></span>
      <div className="min-w-0">
        <dt className="text-sm text-haze">{label}</dt>
        <dd className="font-semibold leading-snug">{children}</dd>
      </div>
    </div>
  );
}

function Past({ event }: { event: ClubEvent }) {
  const poster = eventPosters[event.eventId];
  return (
    <details className="group glass-card transition hover:border-pink/60 open:border-pink/60">
      <summary className="flex min-h-20 cursor-pointer list-none items-center gap-4 rounded-2xl px-5 py-4 [&::-webkit-details-marker]:hidden">
        <span className="size-2.5 shrink-0 rounded-full bg-pink shadow-[0_0_0.75rem_var(--color-pink)] group-open:bg-orange" />
        <span className="min-w-0 flex-1">
          <h3 className="break-words text-xl">{event.title}</h3>
          <span className="text-sm text-haze">{event.status === "cancelled" ? "Cancelled" : formatDay(event.date)}</span>
        </span>
        <span className="icon-tile size-10! rounded-full! group-hover:border-orange group-hover:text-orange-bright"><Icon name="arrow-up-right" className="size-4 transition-transform group-open:rotate-90" /></span>
      </summary>
      <div className="border-t border-rule px-5 pb-6 pt-5">
        {poster && <Image src={poster} alt={`Poster for ${event.title}`} width={724} height={1024} sizes="(min-width: 640px) 22rem, 85vw" className="mb-5 h-auto w-full rounded-lg" />}
        <p className="whitespace-pre-line text-haze">{splitNote(event.description).text}</p>
      </div>
    </details>
  );
}
