import type { Metadata } from "next";
import Image from "next/image";
import RegisterPanel from "@/components/events/RegisterPanel";
import { contact, eventPosters, programmes, socials } from "@/content/club";
import { formatDay, formatDayTime, formatPrice, formatShortDayTime, splitNote, teamLabel, type OpenEvent } from "@/lib/events";
import { getOpenEvent, getPastEvents } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Events",
  description: "Register for the next event, and see what the Cybersecurity Club of GCET has run before: Cyber Congress, Chakravyuh and Shastra.",
};

export default async function EventsPage() {
  const [event, past] = await Promise.all([getOpenEvent(), getPastEvents()]);

  return (
    <div className="page py-12 sm:py-16">
      {event ? (
        <Featured event={event} />
      ) : (
        <section className="max-w-[40rem]">
          <h1 className="text-4xl font-extrabold font-stretch-125% sm:text-5xl">
            {event === null ? "Nothing is open for registration yet" : "Events"}
          </h1>
          <p className="mt-5 text-lg text-haze">
            {event === null ? (
              <>
                We announce new events here and on{" "}
                <a href={socials[0].href} target="_blank" rel="noopener noreferrer" className="text-paper underline underline-offset-4">Instagram</a>.
                Until then, here&apos;s what we&apos;ve run.
              </>
            ) : (
              <>We couldn&apos;t load the current event. Refresh this page in a minute, or write to {contact.email}.</>
            )}
          </p>
          <RegisterPanel event={null} />
        </section>
      )}

      {past.length > 0 && (
        <section className="mt-20">
          <h2 className="text-3xl">Past events</h2>
          <ul className="mt-6 divide-y divide-rule border-y border-rule">
            {past.map((item) => {
              const poster = eventPosters[item.eventId];
              return (
                <li key={item.eventId}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-5 [&::-webkit-details-marker]:hidden">
                      <h3 className="min-w-0 flex-1 basis-72 text-xl group-hover:underline group-hover:underline-offset-4">{item.title}</h3>
                      <span className="text-haze">{item.status === "cancelled" ? "Cancelled" : formatDay(item.date)}</span>
                      <span className="text-haze group-open:hidden">Show details</span>
                      <span className="hidden text-haze group-open:inline">Hide details</span>
                    </summary>
                    <div className="flex flex-col gap-6 pb-7 sm:flex-row">
                      {poster && (
                        <Image src={poster} alt={`Poster for ${item.title}`} width={724} height={1024} sizes="200px" className="h-auto w-44 shrink-0 self-start rounded" />
                      )}
                      <p className="max-w-[42rem] whitespace-pre-line text-haze">{splitNote(item.description).text}</p>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-20">
        <h2 className="text-3xl">Events we&apos;re known for</h2>
        <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {programmes.map((item) => (
            <li key={item.name}>
              <h3 className="text-xl">{item.name}</h3>
              <p className="mt-2 text-haze">{item.summary} {item.detail}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Featured({ event }: { event: OpenEvent }) {
  const { text, note } = splitNote(event.description);
  const poster = eventPosters[event.eventId];
  const facts = [
    { label: "When", value: formatDayTime(event.date) },
    { label: "Where", value: event.location || "To be announced" },
    { label: "Price", value: formatPrice(event) },
    { label: "Team size", value: teamLabel(event) },
    { label: "Register by", value: formatShortDayTime(event.deadline) },
    {
      label: "Places",
      value: `${event.placesLeft} of ${event.capacity} left`,
      detail: event.teamMax > 1 ? "A team takes one place." : undefined,
    },
  ];

  return (
    <section className={`grid gap-x-14 gap-y-10 ${poster ? "lg:grid-cols-[1.6fr_1fr]" : ""}`}>
      <div className="min-w-0">
        <h1 className="max-w-[22ch] break-words text-[clamp(2.1rem,1.4rem+3vw,3.75rem)] font-extrabold leading-[1.05] tracking-[-0.01em] font-stretch-120%">
          {event.title}
        </h1>

        <dl className="mt-8 grid max-w-3xl gap-x-10 border-t border-rule sm:grid-cols-2">
          {facts.map((fact) => (
            <div key={fact.label} className="grid grid-cols-[6rem_1fr] gap-3 border-b border-rule py-3">
              <dt className="text-haze">{fact.label}</dt>
              <dd className="font-semibold">
                {fact.value}
                {fact.detail && <span className="block text-sm font-normal text-haze">{fact.detail}</span>}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-8"><RegisterPanel event={event} /></div>

        <p className="mt-10 max-w-[42rem] whitespace-pre-line text-lg">{text}</p>
        {note && <p className="mt-5 max-w-[42rem] rounded-lg bg-violet px-4 py-3"><strong>Please note:</strong> {note}</p>}
      </div>
      {poster && (
        <Image src={poster} alt={`Poster for ${event.title}`} width={724} height={1024} priority sizes="(min-width: 1024px) 420px, 100vw" className="h-auto w-full max-w-md rounded-lg" />
      )}
    </section>
  );
}
