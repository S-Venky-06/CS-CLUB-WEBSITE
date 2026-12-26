"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { SelectField, TextArea, TextField } from "@/components/ui/Field";
import { toLocalDateTime } from "@/lib/date";
import { formatDayTime, formatPrice, teamLabel, type ClubEvent } from "@/lib/events";
import { Confirm, Loading, PageHead, Stale, Status } from "./parts";
import { send } from "./send";
import { useToast } from "./Toast";
import { useAdminData } from "./useAdminData";

const STATUS = {
  active: { label: "Active", tone: "ok" },
  completed: { label: "Finished", tone: "wait" },
  cancelled: { label: "Cancelled", tone: "bad" },
} as const;

/** Mirrors the server: the first active event before its closing date, or else the first active one. */
const onWebsite = (events: ClubEvent[], now: number) => {
  const active = events.filter((event) => event.status === "active");
  return active.find((event) => Date.parse(event.deadline) > now) ?? active[0];
};

export default function Events() {
  const { data: events, error, reload } = useAdminData<ClubEvent[]>("/admin/events");
  const [editing, setEditing] = useState<ClubEvent | "new" | null>(null);
  const [cancelling, setCancelling] = useState<ClubEvent | null>(null);
  const [now] = useState(() => Date.now());
  const toast = useToast();

  const head = <PageHead title="Events" actions={<Button onClick={() => setEditing("new")} disabled={!events}>Add event</Button>} />;
  if (!events) return <>{head}<Loading error={error} onRetry={reload} /></>;

  const live = onWebsite(events, now);
  const active = events.filter((event) => event.status === "active");
  const past = events.filter((event) => event.status !== "active").sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  async function cancel() {
    const reply = await send("DELETE", `/admin/events/${encodeURIComponent(cancelling!.eventId)}`);
    if (reply.error) return reply.error;
    toast("Event cancelled. The website updates in a few seconds.");
    void reload();
  }

  const list = (items: ClubEvent[]) => (
    <ul className="mt-3 glass-card overflow-clip divide-y divide-rule">
      {items.map((event) => (
        <li key={event.eventId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-5">
          <div className="min-w-0 max-w-2xl">
            <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
              {event.title}
              <Status tone={STATUS[event.status]?.tone ?? "wait"}>{STATUS[event.status]?.label ?? event.status}</Status>
              {event === live && <span className="text-sm font-semibold text-haze">On the website now</span>}
            </h3>
            <p className="mt-1 text-haze">{[formatDayTime(event.date), event.location].filter(Boolean).join(", ")}</p>
            <p className="text-haze">{formatPrice(event)}, {event.capacity} places, {teamLabel(event).toLowerCase()}</p>
            {event.status === "active" && Date.parse(event.deadline) <= now && (
              <p className="mt-1 font-semibold text-orange-bright">Past its closing date, but still taking registrations. Mark it finished to stop them.</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="quiet" size="small" onClick={() => setEditing(event)} aria-label={`Edit ${event.title}`}>Edit</Button>
            {event.status === "active" && <Button variant="danger" size="small" onClick={() => setCancelling(event)} aria-label={`Cancel ${event.title}`}>Cancel event</Button>}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {head}
      <Stale error={error} onRetry={reload} />
      <section aria-labelledby="active-events">
        <h2 id="active-events" className="text-xl">Active</h2>
        {active.length === 0 ? <p className="mt-2 text-haze">Nothing is active, so the website shows that no event is open.</p> : list(active)}
        {active.length > 1 && <p className="mt-3 max-w-2xl text-haze">The website shows one event at a time: the first active one that hasn&apos;t passed its closing date.</p>}
      </section>
      {past.length > 0 && (
        <section aria-labelledby="past-events" className="mt-10">
          <h2 id="past-events" className="text-xl">Finished and cancelled</h2>
          {list(past)}
        </section>
      )}

      {editing && (
        <EventForm
          event={editing === "new" ? null : editing}
          taken={events.map((event) => event.eventId.toLowerCase())}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            toast(message);
            void reload();
          }}
        />
      )}
      <Confirm open={cancelling !== null} title="Cancel this event?" action="Cancel event" danger onConfirm={cancel} onClose={() => setCancelling(null)}>
        <p><strong>{cancelling?.title}</strong> will stop taking registrations and move to past events, marked as cancelled.</p>
        <p>Nobody is told or refunded automatically. Refund people from the Cashfree dashboard and post an announcement.</p>
      </Confirm>
    </>
  );
}

const suggestId = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "");

type Values = Record<"title" | "eventId" | "description" | "location" | "date" | "deadline" | "capacity" | "price" | "teamMin" | "teamMax" | "status", string>;

function check(values: Values, isNew: boolean, taken: string[]): Partial<Values> {
  const errors: Partial<Values> = {};
  const whole = (value: string) => /^\d+$/.test(value.trim());
  if (values.title.trim().length < 3) errors.title = "Enter a title of at least 3 letters.";
  if (isNew) {
    if (!/^[a-zA-Z0-9-_]{2,50}$/.test(values.eventId)) errors.eventId = "Use 2 to 50 letters, numbers, hyphens or underscores.";
    else if (taken.includes(values.eventId.toLowerCase())) errors.eventId = "Another event already uses this ID.";
  }
  if (values.description.trim().length < 10) errors.description = "Describe the event in at least 10 letters.";
  if (!values.date) errors.date = "Choose when the event starts.";
  if (!values.deadline) errors.deadline = "Choose when registration closes.";
  if (!whole(values.capacity) || Number(values.capacity) < 1) errors.capacity = "Enter a whole number, 1 or more.";
  if (!whole(values.price)) errors.price = "Enter whole rupees, or 0 if it's free.";
  if (Number(values.teamMin) > Number(values.teamMax)) errors.teamMax = "This can't be smaller than the smallest team.";
  return errors;
}

/** Points out a date that looks like a mistake, without stopping anyone from saving it. */
function closingHint({ date, deadline, status }: Values, now: number) {
  const closes = new Date(deadline).getTime();
  if (status === "active" && closes <= now) return "This has already passed. The event will still take registrations while it's active.";
  if (closes > new Date(date).getTime()) return "This is after the event starts. Check that you meant that.";
  return "Shown on the website with a countdown. You close registration yourself, by choosing Finished.";
}

interface EventFormProps {
  event: ClubEvent | null;
  taken: string[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function EventForm({ event, taken, onClose, onSaved }: EventFormProps) {
  const [values, setValues] = useState<Values>({
    title: event?.title ?? "",
    eventId: event?.eventId ?? "",
    description: event?.description ?? "",
    location: event?.location ?? "",
    date: event ? toLocalDateTime(event.date) : "",
    deadline: event ? toLocalDateTime(event.deadline) : "",
    capacity: event ? String(event.capacity) : "",
    price: String(event?.price ?? 0),
    teamMin: String(event?.teamMin ?? 1),
    teamMax: String(event?.teamMax ?? 4),
    status: event?.status ?? "active",
  });
  const [ownId, setOwnId] = useState(false);
  const [errors, setErrors] = useState<Partial<Values>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [now] = useState(() => Date.now());

  function change(key: keyof Values, value: string) {
    setTouched(true);
    setErrors({ ...errors, [key]: undefined });
    setValues({ ...values, [key]: value, ...(key === "title" && !event && !ownId && { eventId: suggestId(value) }) });
  }

  const field = (key: keyof Values) => ({
    id: `event-${key}`,
    value: values[key],
    error: errors[key],
    onChange: (input: { target: { value: string } }) => change(key, input.target.value),
  });

  async function save(submit: React.FormEvent) {
    submit.preventDefault();
    const found = check(values, !event, taken);
    setErrors(found);
    setProblem("");
    const first = Object.keys(found)[0];
    if (first) return document.getElementById(`event-${first}`)?.focus();

    setBusy(true);
    const body = {
      title: values.title.trim(),
      description: values.description.trim(),
      location: values.location.trim(),
      date: new Date(values.date).toISOString(),
      deadline: new Date(values.deadline).toISOString(),
      capacity: Number(values.capacity),
      price: Number(values.price),
      teamMin: Number(values.teamMin),
      teamMax: Number(values.teamMax),
      status: values.status,
    };
    const reply = event
      ? await send("PUT", `/admin/events/${encodeURIComponent(event.eventId)}`, body)
      : await send("POST", "/admin/events", { ...body, eventId: values.eventId });
    setBusy(false);
    if (reply.error) setProblem(reply.error);
    else onSaved(event ? "Changes saved. The website updates in a few seconds." : "Event added. It appears on the website in a few seconds.");
  }

  const close = () => {
    if (busy) return;
    if (touched && !leaving) setLeaving(true);
    else onClose();
  };
  const sizes = [1, 2, 3, 4].map((size) => <option key={size} value={size}>{size}</option>);

  return (
    <Dialog
      open
      onClose={close}
      title={event ? "Edit event" : "Add event"}
      tall
      wide
      footer={
        leaving ? (
          <div role="alert" className="flex flex-wrap items-center justify-end gap-3">
            <p className="mr-auto font-medium">Leave without saving?</p>
            <Button variant="danger" onClick={onClose}>Discard changes</Button>
            <Button variant="quiet" onClick={() => setLeaving(false)}>Keep editing</Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-3">
            {problem && <p role="alert" className="mr-auto font-medium text-bad">{problem}</p>}
            <Button type="submit" form="event-form" busy={busy}>{event ? "Save changes" : "Add event"}</Button>
          </div>
        )
      }
    >
      <form id="event-form" noValidate onSubmit={(submit) => void save(submit)} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><TextField label="Title" maxLength={100} {...field("title")} /></div>
        <div className="sm:col-span-2">
          <TextField
            label="Event ID"
            maxLength={50}
            readOnly={!!event}
            spellCheck={false}
            hint={event ? "This can't be changed, because registrations point to it." : "Filled in from the title. It can't be changed later."}
            {...field("eventId")}
            onChange={(input) => { setOwnId(true); change("eventId", input.target.value); }}
          />
        </div>
        <div className="sm:col-span-2">
          <TextArea label="Description" rows={5} maxLength={2000} hint={<>Anything after &ldquo;Note:&rdquo; is shown separately, for things people must bring or know.</>} {...field("description")} />
        </div>
        <TextField label="Starts" type="datetime-local" {...field("date")} />
        <TextField label="Registration closes" type="datetime-local" hint={closingHint(values, now)} {...field("deadline")} />
        <div className="sm:col-span-2"><TextField label="Venue" maxLength={100} {...field("location")} /></div>
        <TextField label="Places" inputMode="numeric" hint="A team takes one place, whatever its size." {...field("capacity")} />
        <TextField label="Price per person, in rupees" inputMode="numeric" hint={event ? "A new price only applies to people who haven't paid yet." : "0 makes it free."} {...field("price")} />
        <SelectField label="Smallest team" hint="1 lets people come alone." {...field("teamMin")}>{sizes}</SelectField>
        <SelectField label="Largest team" {...field("teamMax")}>{sizes}</SelectField>
        <div className="sm:col-span-2">
          <SelectField label="Status" hint="Active events take registrations until you choose Finished." {...field("status")}>
            <option value="active">Active</option>
            <option value="completed">Finished</option>
            <option value="cancelled">Cancelled</option>
          </SelectField>
        </div>
      </form>
    </Dialog>
  );
}
