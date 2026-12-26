"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { SelectField } from "@/components/ui/Field";
import { markAttendance } from "@/lib/attendance";
import { formatDay, isComplete, type ClubEvent } from "@/lib/events";
import { matchesSearch, paymentState, type Person } from "@/lib/registrations";
import { Loading, PageHead, Stale, Status, useFirst } from "./parts";
import { useAdminData } from "./useAdminData";
import { usePeople } from "./useAttendance";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export default function CheckIn() {
  const params = useSearchParams();
  const { data: events, error: eventsError, reload: reloadEvents } = useAdminData<ClubEvent[]>("/admin/events");
  const { registrations, people, error, reload } = usePeople({ every: 45_000 });
  const [chosen, setChosen] = useState(params.get("event") ?? "");
  const [search, setSearch] = useState("");
  const [said, setSaid] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const eventId = chosen || events?.find((event) => event.status === "active")?.eventId || events?.at(-1)?.eventId || "";
  const attending = useMemo(
    () => people.filter((person) => person.registration.eventId === eventId).sort((a, b) => a.name.localeCompare(b.name)),
    [people, eventId],
  );
  const matches = useMemo(() => (search.trim() ? attending.filter((person) => matchesSearch(person, search)) : attending), [attending, search]);
  const { shown, more } = useFirst(matches, 40, `${eventId} ${search}`);

  if (!events || !registrations) {
    return (
      <>
        <PageHead title="Check-in" />
        <Loading error={eventsError ?? error} onRetry={() => { void reloadEvents(); void reload(); }} />
      </>
    );
  }

  function mark(person: Person, present: boolean) {
    markAttendance({ registrationId: person.registration.registrationId, rollNumber: person.rollNumber, present });
    setSaid(`${person.name} marked ${present ? "present" : "absent"}.`);
  }

  /** Enter marks the person when there is no doubt who is meant, ready for the next one. */
  function onEnter(event: React.FormEvent) {
    event.preventDefault();
    if (!search.trim()) return;
    const exact = matches.filter((person) => same(person.rollNumber, search));
    const person = exact.length === 1 ? exact[0] : matches.length === 1 ? matches[0] : null;
    if (!person || !person.rollNumber) {
      setSaid(matches.length === 0 ? "Nobody matches that." : `${matches.length} people match. Type more, or pick one from the list.`);
      return;
    }
    if (person.present) setSaid(`${person.name} is already marked present.`);
    else mark(person, true);
    setSearch("");
    input.current?.focus();
  }

  const present = attending.filter((person) => person.present).length;
  // Someone who never paid only counts once they have actually come.
  const expected = attending.filter((person) => person.present || isComplete(person.registration)).length;

  return (
    <>
      <PageHead title="Check-in">Type a roll number or name. Press Enter when only one person is left, or tap their button.</PageHead>
      <Stale error={error} onRetry={reload} />

      <div className="max-w-3xl">
        <SelectField id="event" label="Event" value={eventId} onChange={(event) => { setChosen(event.target.value); setSaid(""); }}>
          {events.length === 0 && <option value="">No events yet</option>}
          {events.map((event) => <option key={event.eventId} value={event.eventId}>{event.title}, {formatDay(event.date)}</option>)}
        </SelectField>

        <form onSubmit={onEnter} role="search" className="sticky top-16 z-10 -mx-1 bg-ink px-1 pb-3 pt-5 lg:top-0">
          <label htmlFor="who" className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4 font-medium">
            Roll number or name
            <span className="text-haze"><strong className="text-paper">{present}</strong> of {expected} present</span>
          </label>
          <input
            id="who"
            ref={input}
            type="search"
            enterKeyHint="done"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={search}
            onChange={(event) => { setSearch(event.target.value); setSaid(""); }}
            className="min-h-14 w-full rounded-xl border-2 border-line bg-ink px-4 text-xl text-paper"
          />
          <p role="status" className="mt-2 min-h-6 font-medium text-ok">{said}</p>
        </form>

        {attending.length === 0 && <p className="text-haze">Nobody has registered for this event yet.</p>}
        {attending.length > 0 && matches.length === 0 && <p className="text-haze">Nobody at this event matches &ldquo;{search}&rdquo;. Check the event above, or try part of the name.</p>}

        <ul className="glass-card overflow-clip divide-y divide-rule empty:hidden">
          {shown.map((person) => {
            const { registration } = person;
            return (
              <li key={person.key} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="break-words text-lg font-semibold leading-snug">{person.name}</p>
                  <p className="text-haze"><span className="font-semibold text-paper">{person.rollNumber || "No roll number"}</span>, {person.branch} {person.section}</p>
                  {registration.teamName && <p className="break-words text-sm text-haze">{registration.teamName}</p>}
                  {!isComplete(registration) && <div className="mt-1"><Status tone={paymentState(registration).tone}>{paymentState(registration).label}</Status></div>}
                </div>
                <PresentButton person={person} onMark={mark} />
              </li>
            );
          })}
        </ul>
        {more}
      </div>
    </>
  );
}

export function PresentButton({ person, onMark }: { person: Person; onMark: (person: Person, present: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={person.present}
      aria-label={`${person.present ? "Present" : "Mark present"}: ${person.name}`}
      disabled={!person.rollNumber}
      onClick={() => onMark(person, !person.present)}
      className={`min-h-12 w-32 shrink-0 cursor-pointer rounded-xl border font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 ${
        person.present ? "border-ok bg-ok text-ink" : "border-line text-paper bg-raised/70 hover:border-orange hover:bg-orange/10"
      }`}
    >
      {person.present ? "Present" : "Mark present"}
    </button>
  );
}
