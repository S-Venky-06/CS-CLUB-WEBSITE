"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { markAttendance } from "@/lib/attendance";
import { formatShortDayTime, isComplete, type ClubEvent } from "@/lib/events";
import { branchesIn, filterPeople, FILTER_KEYS, paymentState, teamCount, type AdminRegistration, type Filters, type Person } from "@/lib/registrations";
import { PresentButton } from "./CheckIn";
import { Loading, PageHead, Stale, Status, useFirst } from "./parts";
import RegistrationDetails from "./RegistrationDetails";
import ResendFailed from "./ResendFailed";
import { useToast } from "./Toast";
import { useAdminData } from "./useAdminData";
import { usePeople } from "./useAttendance";

type View = "teams" | "people";

/** Filters live in the address, so a filtered list can be bookmarked or sent to another admin. */
function setParams(changes: Record<string, string>) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const query = params.toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

const mark = (person: Person, present: boolean) =>
  markAttendance({ registrationId: person.registration.registrationId, rollNumber: person.rollNumber, present });

export default function Registrations() {
  const params = useSearchParams();
  const toast = useToast();
  const { data: events } = useAdminData<ClubEvent[]>("/admin/events");
  const { registrations, people: unsorted, error, reload } = usePeople();
  const [openId, setOpenId] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const inAddress = params.get("q") ?? "";
  const [search, setSearch] = useState(inAddress);
  const [seen, setSeen] = useState(inAddress);
  if (seen !== inAddress) {
    setSeen(inAddress);
    if (!inAddress) setSearch(""); // "Registrations" was pressed in the menu, or filters were cleared.
  }
  useEffect(() => {
    if (search === inAddress) return;
    const timer = setTimeout(() => setParams({ q: search }), 300);
    return () => clearTimeout(timer);
  }, [search, inAddress]);

  const view: View = params.get("view") === "people" ? "people" : "teams";
  const [event, payment, attendance, branch, email] = ["event", "payment", "attendance", "branch", "email"].map((key) => params.get(key) ?? "");
  const filters = useMemo<Filters>(() => ({ q: search, event, payment, attendance, branch, email }), [search, event, payment, attendance, branch, email]);

  const people = useMemo(
    () => [...unsorted].sort((a, b) => b.registration.registeredAt.localeCompare(a.registration.registeredAt)),
    [unsorted],
  );
  const branches = useMemo(() => branchesIn(people), [people]);
  const matching = useMemo(() => filterPeople(people, filters), [people, filters]);
  const teams = useMemo(() => [...new Set(matching.map((person) => person.registration))], [matching]);
  const byTeam = useMemo(() => {
    const groups = new Map<string, Person[]>();
    for (const person of people) {
      const id = person.registration.registrationId;
      groups.set(id, [...(groups.get(id) ?? []), person]);
    }
    return groups;
  }, [people]);
  const resetOn = `${view} ${JSON.stringify(filters)}`;
  const teamPage = useFirst(teams, 50, resetOn);
  const peoplePage = useFirst(matching, 50, resetOn);

  if (!registrations) {
    return <><PageHead title="Registrations" /><Loading error={error} onRetry={reload} /></>;
  }

  const titles = new Map(events?.map((item) => [item.eventId, item.title]));
  const eventIds = [...new Set([...(events ?? []).map((item) => item.eventId), ...registrations.map((item) => item.eventId)])];
  const used = FILTER_KEYS.filter((key) => filters[key]).length;
  const hidden = used - (filters.q ? 1 : 0);
  const failedEmails = registrations.filter((item) => isComplete(item) && item.emailStatus === "FAILED").length;
  const presentIn = (team: AdminRegistration) => (byTeam.get(team.registrationId) ?? []).filter((person) => person.present).length;
  const count = view === "teams" ? teams.length : matching.length;

  const report = () => ({
    name: ["registrations", event || "all-events", view, payment, attendance, branch].filter(Boolean).join("-").replace(/[^\w-]+/g, "_"),
    about: [event ? titles.get(event) ?? event : "All events", branch, payment && `payment: ${payment}`, attendance && `attendance: ${attendance}`, email && `email: ${email}`, search && `search: ${search}`].filter(Boolean).join(", "),
    view, teams, people: matching,
  });

  async function print() {
    setPrinting(true);
    try {
      const { exportPdf } = await import("@/lib/admin-export");
      await exportPdf(report());
    } catch {
      toast("The PDF couldn't be made. Check your connection and try again.", "problem");
    }
    setPrinting(false);
  }

  async function save() {
    try {
      const { exportCsv } = await import("@/lib/admin-export");
      exportCsv(report());
    } catch {
      toast("The file couldn't be made. Check your connection and try again.", "problem");
    }
  }

  const select = (key: keyof Filters, label: string, options: [string, string][]) => (
    <SelectField id={key} label={label} value={filters[key]} onChange={(change) => setParams({ [key]: change.target.value })}>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </SelectField>
  );

  return (
    <>
      <PageHead
        title="Registrations"
        actions={<>
          <Button variant="quiet" size="small" disabled={count === 0} onClick={() => void save()}>Download CSV</Button>
          <Button variant="quiet" size="small" disabled={count === 0} busy={printing} onClick={() => void print()}>Download PDF</Button>
        </>}
      />
      <Stale error={error} onRetry={reload} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <TextField id="q" type="search" label="Search" autoComplete="off" value={search} onChange={(change) => setSearch(change.target.value)} placeholder="Name, roll number or team" />
        <Button variant="quiet" aria-expanded={filtersOpen} aria-controls="filters" className="sm:hidden" onClick={() => setFiltersOpen(!filtersOpen)}>
          {filtersOpen ? "Hide filters" : hidden > 0 ? `Filters, ${hidden} on` : "Filters"}
        </Button>
        <div id="filters" className={`${filtersOpen ? "grid" : "hidden"} gap-4 sm:contents`}>
        {select("event", "Event", [["", "All events"], ...eventIds.map((id): [string, string] => [id, titles.get(id) ?? id])])}
        {select("payment", "Payment", [["", "Any"], ["complete", "Paid or free"], ["unpaid", "Not paid"], ["failed", "Payment failed"]])}
        {select("attendance", "Attendance", [["", "Any"], ["present", "Present"], ["absent", "Absent"]])}
        {select("branch", "Branch", [["", "All branches"], ...branches.map((name): [string, string] => [name, name])])}
        {select("email", "Confirmation email", [["", "Any"], ["sent", "Sent"], ["failed", "Failed"]])}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-4">
        <div role="group" aria-label="Show as" className="flex rounded-xl border border-line bg-raised/60 p-1">
          {(["teams", "people"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setParams({ view: option === "people" ? option : "" })}
              className={`min-h-10 cursor-pointer rounded-lg px-4 font-semibold transition ${view === option ? "btn-glow" : "text-haze hover:text-paper"}`}
            >
              {option === "teams" ? "Registrations" : "People"}
            </button>
          ))}
        </div>
        <p role="status" className="text-haze">
          <strong className="text-paper">{count}</strong> {view === "teams" ? (count === 1 ? "registration" : "registrations") : count === 1 ? "person" : "people"}
          {view === "teams" && (attendance || branch) && " with at least one matching person"}
        </p>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {used > 0 && <Button variant="plain" size="small" onClick={() => { setSearch(""); setParams(Object.fromEntries(FILTER_KEYS.map((key) => [key, ""]))); }}>Clear filters</Button>}
          {failedEmails > 0 && <ResendFailed />}
        </div>
      </div>

      {count === 0 && (
        <p className="py-8 text-haze">{registrations.length === 0 ? "Nobody has registered yet. Registrations show up here as soon as they come in." : "Nothing matches these filters."}</p>
      )}

      {view === "teams" ? (
        <>
          <ul className="glass-card overflow-clip divide-y divide-rule empty:hidden">
            {teamPage.shown.map((team) => {
              const payment = paymentState(team);
              return (
                <li key={team.registrationId} className="relative grid gap-x-6 gap-y-2 px-4 py-4 transition-colors hover:bg-violet/20 md:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_minmax(0,1.4fr)] md:items-center md:px-5">
                  <div className="min-w-0">
                    <button type="button" onClick={() => setOpenId(team.registrationId)} className="cursor-pointer break-words text-left text-lg font-semibold leading-snug underline-offset-4 before:absolute before:inset-0 hover:underline">
                      {team.teamName || team.name}
                    </button>
                    <p className="break-words text-haze">{team.teamName && `${team.name}, `}{team.rollNumber}, {team.branch} {team.section}</p>
                  </div>
                  <div className="text-haze">
                    {!event && <p className="break-words text-paper">{titles.get(team.eventId) ?? team.eventId}</p>}
                    <p>{formatShortDayTime(team.registeredAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Status tone={payment.tone}>{payment.label}</Status>
                    <span className="text-haze">{presentIn(team)} of {teamCount(team)} present</span>
                    {isComplete(team) && team.emailStatus === "FAILED" && <Status tone="bad">Email failed</Status>}
                  </div>
                </li>
              );
            })}
          </ul>
          {teamPage.more}
        </>
      ) : (
        <>
          <ul className="glass-card overflow-clip divide-y divide-rule empty:hidden">
            {peoplePage.shown.map((person) => {
              const { registration } = person;
              const payment = paymentState(registration);
              return (
                <li key={person.key} className="flex items-center justify-between gap-4 px-4 py-3 md:px-5">
                  <div className="grid min-w-0 flex-1 gap-x-6 gap-y-1 md:grid-cols-3 md:items-center">
                    <div className="min-w-0">
                      <button type="button" onClick={() => setOpenId(registration.registrationId)} className="cursor-pointer break-words text-left text-lg font-semibold leading-snug underline-offset-4 hover:underline">{person.name}</button>
                      <p className="text-haze">{person.rollNumber}, {person.branch} {person.section}</p>
                    </div>
                    <div className="min-w-0 text-haze">
                      <p className="break-words">{registration.teamName ? `${registration.teamName}${person.isLead ? ", lead" : ""}` : "On their own"}</p>
                      <p>{person.phone}</p>
                    </div>
                    <div><Status tone={payment.tone}>{payment.label}</Status></div>
                  </div>
                  <PresentButton person={person} onMark={mark} />
                </li>
              );
            })}
          </ul>
          {peoplePage.more}
        </>
      )}

      <RegistrationDetails
        registration={registrations.find((item) => item.registrationId === openId) ?? null}
        people={byTeam.get(openId ?? "") ?? []}
        eventTitle={(id) => titles.get(id) ?? id}
        onMark={mark}
        onClose={() => setOpenId(null)}
      />
    </>
  );
}
