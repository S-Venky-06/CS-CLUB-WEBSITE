"use client";

import Link from "next/link";
import SignalArcs from "@/components/site/SignalArcs";
import { buttonClass } from "@/components/ui/Button";
import { useState } from "react";
import { formatDayTime, type ClubEvent } from "@/lib/events";
import { Loading, PageHead, Stale } from "./parts";
import ResendFailed from "./ResendFailed";
import { useAdminData } from "./useAdminData";

interface Summary {
  registrationOpen: boolean;
  totalEvents: number;
  totalRegistrations: number;
  failedEmails: number;
  activeEvents: (ClubEvent & { placesTaken: number; registered: number; people: number; present: number; unpaid: number })[];
}

export default function Overview() {
  const { data, error, reload } = useAdminData<Summary>("/admin/summary");
  const [now] = useState(() => Date.now());
  if (!data) return <><PageHead title="Overview" /><Loading error={error} onRetry={reload} /></>;

  const unpaid = data.activeEvents.filter((event) => event.unpaid > 0);
  const overdue = data.activeEvents.filter((event) => Date.parse(event.deadline) <= now);
  const nothing = data.registrationOpen && data.failedEmails === 0 && unpaid.length === 0 && overdue.length === 0;

  return (
    <>
      <PageHead title="Overview" />
      <Stale error={error} onRetry={reload} />
      <dl className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Total label="Registrations so far" value={data.totalRegistrations} />
        <Total label="Events so far" value={data.totalEvents} />
        <Total label={data.activeEvents.length === 1 ? "Active event" : "Active events"} value={data.activeEvents.length} />
        <Total label="Registration" value={data.registrationOpen ? "On" : "Off"} />
      </dl>

      <section aria-labelledby="attention">
        <h2 id="attention" className="text-xl">Needs attention</h2>
        {nothing ? (
          <p className="mt-2 text-haze">Nothing right now.</p>
        ) : (
          <ul className="mt-3 glass-card overflow-clip divide-y divide-rule">
            {!data.registrationOpen && (
              <Item text="Registration is switched off, so nobody can sign up.">
                <Link href="/dashboard/settings" className={buttonClass("quiet", "small")}>Open settings</Link>
              </Item>
            )}
            {overdue.map((event) => (
              <Item key={`overdue-${event.eventId}`} text={`${event.title} is past its closing date but still takes registrations. Mark it finished to stop them.`}>
                <Link href="/dashboard/events" className={buttonClass("quiet", "small")}>Open events</Link>
              </Item>
            ))}
            {unpaid.map((event) => (
              <Item key={event.eventId} text={`${event.unpaid} unpaid ${event.unpaid === 1 ? "registration" : "registrations"} for ${event.title}.`}>
                <Link href={`/dashboard/registrations?event=${encodeURIComponent(event.eventId)}&payment=unpaid`} className={buttonClass("quiet", "small")}>See who</Link>
              </Item>
            ))}
            {data.failedEmails > 0 && (
              <Item text={`${data.failedEmails} confirmation ${data.failedEmails === 1 ? "email" : "emails"} didn't go out.`}>
                <Link href="/dashboard/registrations?email=failed" className={buttonClass("plain", "small")}>See who</Link>
                <ResendFailed onDone={() => void reload()} />
              </Item>
            )}
          </ul>
        )}
      </section>

      <section aria-labelledby="active" className="mt-10">
        <h2 id="active" className="text-xl">{data.activeEvents.length === 1 ? "Active event" : "Active events"}</h2>
        {data.activeEvents.length === 0 && (
          <p className="mt-2 text-haze">No event is active. <Link href="/dashboard/events" className="text-paper underline underline-offset-4">Add or reopen one</Link> to take registrations.</p>
        )}
        {data.activeEvents.map((event) => (
          <article key={event.eventId} className="glass-prominent glass-line mt-4 flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:gap-9 sm:p-8">
            <SignalArcs taken={event.capacity > 0 ? event.placesTaken / event.capacity : 0} className="size-32 shrink-0 sm:size-40" />
            <div className="min-w-0">
              <h3 className="text-2xl">{event.title}</h3>
              <p className="mt-1 text-haze">{[formatDayTime(event.date), event.location].filter(Boolean).join(", ")}</p>
              <dl className="mt-4 grid gap-x-8 gap-y-1 sm:grid-cols-[auto_1fr]">
                <Fact label="Places taken" value={`${event.placesTaken} of ${event.capacity}`} />
                <Fact label="Confirmed" value={`${event.registered} ${event.registered === 1 ? "registration" : "registrations"}, ${event.people} ${event.people === 1 ? "person" : "people"}`} />
                <Fact label="Checked in" value={`${event.present} of ${event.people}`} />
                <Fact label="Closing date" value={formatDayTime(event.deadline)} />
              </dl>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={`/dashboard/check-in?event=${encodeURIComponent(event.eventId)}`} className={buttonClass("main")}>Start check-in</Link>
                <Link href={`/dashboard/registrations?event=${encodeURIComponent(event.eventId)}`} className={buttonClass("quiet")}>See registrations</Link>
              </div>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function Total({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="glass-card glass-line flex flex-col-reverse p-4 sm:p-5">
      <dt className="text-sm text-haze">{label}</dt>
      <dd className="font-heading text-3xl font-bold tabular-nums sm:text-4xl">{value}</dd>
    </div>
  );
}

function Item({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-5">
      <span>{text}</span>
      <span className="flex flex-wrap gap-2">{children}</span>
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="contents">
      <dt className="text-haze">{label}</dt>
      <dd className="mb-2 font-semibold sm:mb-0">{value}</dd>
    </div>
  );
}
