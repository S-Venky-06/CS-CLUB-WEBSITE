"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { SelectField, TextField } from "@/components/ui/Field";
import type { SessionUser } from "@/components/providers/AuthProvider";
import { checkTeam, checkTeammate, checkYou, saveDraft, type Draft, type Errors } from "@/lib/draft";
import type { OpenEvent, Teammate } from "@/lib/events";
import type { Notice, Phase } from "./useRegistration";
import { useOnline } from "./useOnline";

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const BRANCHES = ["CSE", "CSE (AIML)", "CSE (DS)", "CSE (CS)", "IT", "ECE", "EEE", "MECH", "CIVIL", "Others"];

type Step = "team" | "you" | "teammates" | "review";
const stepTitles: Record<Step, string> = {
  team: "Your team",
  you: "Your details",
  teammates: "Your teammates",
  review: "Check and confirm",
};

interface Props {
  event: OpenEvent;
  user: SessionUser | null;
  start: Draft;
  /** Opens on the last step, for someone who only has payment left. */
  atReview: boolean;
  phase: Phase;
  notice: Notice | null;
  onNoticeAction: (action: NonNullable<Notice["action"]>) => void;
  onSubmit: (draft: Draft) => void;
  onClose: () => void;
}

export default function RegistrationForm({ event, user, start, atReview, phase, notice, onNoticeAction, onSubmit, onClose }: Props) {
  const [draft, setDraft] = useState(start);
  const [step, setStep] = useState<Step>(atReview ? "review" : event.teamMax > 1 ? "team" : "you");
  const [way, setWay] = useState<"on" | "back" | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [slow, setSlow] = useState(false);
  const online = useOnline();
  const body = useRef<HTMLDivElement>(null);
  const email = user?.email ?? "";

  const steps: Step[] = [
    ...(event.teamMax > 1 ? (["team"] as const) : []),
    "you",
    ...(draft.teamSize > 1 ? (["teammates"] as const) : []),
    "review",
  ];
  const position = steps.indexOf(step);
  const total = event.price * draft.teamSize;
  const mates = draft.teammates.slice(0, draft.teamSize - 1);

  useEffect(() => {
    if (email) saveDraft(event.eventId, email, draft);
  }, [draft, email, event.eventId]);

  useEffect(() => {
    if (phase !== "saving") return;
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [phase]);

  function change(patch: Partial<Draft>, field: string) {
    setDraft((old) => ({ ...old, ...patch }));
    setErrors((old) => {
      if (!old[field]) return old;
      const rest = { ...old };
      delete rest[field];
      return rest;
    });
  }

  function changeMate(index: number, patch: Partial<Teammate>, field: string) {
    change({ teammates: draft.teammates.map((mate, i) => (i === index ? { ...mate, ...patch } : mate)) }, `mate${index}-${field}`);
  }

  function errorsIn(which: Step): Errors {
    if (which === "team") return checkTeam(draft);
    if (which === "you") return checkYou(draft);
    if (which === "teammates") return Object.assign({}, ...mates.map((_, index) => checkTeammate(draft, index)));
    return {};
  }

  function goTo(next: Step) {
    setWay(steps.indexOf(next) < position ? "back" : "on");
    setStep(next);
    setErrors({});
    body.current?.parentElement?.scrollTo(0, 0);
    // Moves screen readers and keyboards to the new step.
    requestAnimationFrame(() => body.current?.querySelector<HTMLElement>("h3")?.focus());
  }

  /** Shows what needs fixing and puts the cursor in the first such field. */
  function stopAt(which: Step, found: Errors) {
    setStep(which);
    setErrors(found);
    requestAnimationFrame(() => body.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
  }

  function forward() {
    if (step !== "review") {
      const found = errorsIn(step);
      return Object.keys(found).length ? stopAt(step, found) : goTo(steps[position + 1]);
    }
    for (const which of steps) {
      const found = errorsIn(which);
      if (Object.keys(found).length) return stopAt(which, found);
    }
    onSubmit(draft);
  }

  const busy = phase === "saving" || phase === "checking";
  const lastLabel = event.price > 0 ? `Pay ₹${total}` : "Register";
  const busyLabel = phase === "checking" ? "Checking your payment" : event.price > 0 ? "Starting payment" : "Registering";

  return (
    <Dialog
      // The payment window can't appear above an open dialog, so this one steps aside.
      open={phase !== "paying"}
      onClose={() => !busy && onClose()}
      title={`Register for ${event.title}`}
      tall
      footer={
        <div className="space-y-3">
          <div role="status" aria-live="polite" className="space-y-2 text-sm empty:hidden">
            {!online && <p className="text-paper">You&apos;re offline. Your answers are saved, so you can carry on when you&apos;re connected.</p>}
            {slow && <p className="text-haze">Still working. This can take up to 30 seconds on a slow connection.</p>}
            {notice && (
              <p className="text-bad">
                {notice.text}{" "}
                {notice.action && (
                  <button
                    type="button"
                    className="cursor-pointer font-semibold text-paper underline underline-offset-4"
                    onClick={() => onNoticeAction(notice.action!)}
                  >
                    {notice.action === "sign-in" ? "Sign in" : "Check again"}
                  </button>
                )}
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            {position > 0 ? (
              <Button variant="quiet" disabled={busy} onClick={() => goTo(steps[position - 1])}>Back</Button>
            ) : (
              <span />
            )}
            <Button type="submit" form="registration-form" busy={busy} disabled={step === "review" && !online}>
              {busy ? busyLabel : step === "review" ? lastLabel : "Continue"}
            </Button>
          </div>
        </div>
      }
    >
      <form
        id="registration-form"
        noValidate
        onSubmit={(submitEvent) => {
          submitEvent.preventDefault();
          if (!busy) forward();
        }}
      >
        <div ref={body} className="space-y-5">
          <div>
            <div className="mb-4 flex gap-1.5" aria-hidden="true">
              {steps.map((each, i) => <span key={each} className={`h-1 flex-1 rounded-full transition-colors ${i <= position ? "bg-linear-to-r from-pink to-orange" : "bg-rule"}`} />)}
            </div>
            <p className="text-sm font-semibold text-orange-bright">Step {position + 1} of {steps.length}</p>
            <h3 tabIndex={-1} className="mt-1 text-2xl outline-none">{stepTitles[step]}</h3>
          </div>

          <div key={step} className={`space-y-5 ${way ? `step-${way}` : ""}`}>
            {step === "team" && (
              <>
                <fieldset>
                  <legend className="mb-2 font-medium">How many people, counting you?</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {Array.from({ length: event.teamMax - event.teamMin + 1 }, (_, i) => event.teamMin + i).map((size) => (
                      <label
                        key={size}
                        className="flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border border-line bg-ink px-3.5 py-2 transition has-checked:border-orange has-checked:bg-orange/15 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-paper"
                      >
                        <input
                          type="radio"
                          name="teamSize"
                          className="sr-only"
                          checked={draft.teamSize === size}
                          onChange={() => change({ teamSize: size }, "teamSize")}
                        />
                        <span className="font-semibold">{size === 1 ? "Just me" : `${size} people`}</span>
                        {event.price > 0 && <span className="text-sm text-haze">₹{event.price * size}</span>}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {draft.teamSize > 1 && (
                  <>
                    <TextField
                      id="teamName"
                      label="Team name"
                      maxLength={100}
                      value={draft.teamName}
                      error={errors.teamName}
                      onChange={(e) => change({ teamName: e.target.value }, "teamName")}
                    />
                    <p className="text-haze">
                      You&apos;ll be the team leader. Keep your teammates&apos; roll numbers, emails and phone numbers ready.
                    </p>
                  </>
                )}
              </>
            )}

            {step === "you" && (
              <>
                <PersonFields
                  prefix=""
                  person={draft}
                  errors={errors}
                  self
                  onChange={(patch, field) => change(patch, field)}
                />
                <SelectField id="year" label="Year" value={draft.year} error={errors.year} onChange={(e) => change({ year: e.target.value }, "year")}>
                  <option value="" disabled>Choose your year</option>
                  {YEARS.map((year) => <option key={year}>{year}</option>)}
                </SelectField>
                <p className="text-sm text-haze">Your confirmation goes to {email || "the email you sign in with"}.</p>
              </>
            )}

            {step === "teammates" &&
              mates.map((mate, index) => (
                <fieldset key={index} className="space-y-5 border-t border-rule pt-5 first-of-type:border-0 first-of-type:pt-0">
                  <legend className="float-left mb-4 w-full text-lg font-semibold">{mate.name.trim() || `Teammate ${index + 1}`}</legend>
                  <div className="clear-both" />
                  <PersonFields
                    prefix={`mate${index}-`}
                    person={mate}
                    errors={errors}
                    onChange={(patch, field) => changeMate(index, patch, field)}
                  />
                  <TextField
                    id={`mate${index}-email`}
                    label="Email"
                    type="email"
                    inputMode="email"
                    autoCapitalize="none"
                    value={mate.email}
                    error={errors[`mate${index}-email`]}
                    onChange={(e) => changeMate(index, { email: e.target.value }, "email")}
                  />
                </fieldset>
              ))}

            {step === "review" && (
              <>
                <dl className="divide-y divide-rule border-y border-rule">
                  {draft.teamSize > 1 && <Row label="Team" value={`${draft.teamName}, ${draft.teamSize} people`} />}
                  <Row label={draft.teamSize > 1 ? "Leader" : "You"} value={draft.name} detail={`${draft.rollNumber}, ${draft.branch} ${draft.section}, ${draft.year}, ${draft.phone}`} />
                  {mates.map((mate, index) => (
                    <Row key={index} label={`Teammate ${index + 1}`} value={mate.name} detail={`${mate.rollNumber}, ${mate.branch} ${mate.section}, ${mate.phone}, ${mate.email}`} />
                  ))}
                  {event.price > 0 && (
                    <Row label="Total" value={`₹${total}`} detail={draft.teamSize > 1 ? `${draft.teamSize} people at ₹${event.price} each` : undefined} />
                  )}
                </dl>
                {event.price > 0 && (
                  <p className="text-sm text-haze">
                    You&apos;ll pay on a secure Cashfree page. Payments are only refunded if the club cancels the event.{" "}
                    <Link href="/pages/refund-policy" target="_blank" className="text-paper underline underline-offset-4">Refund policy</Link>
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </form>
    </Dialog>
  );
}

function Row({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3">
      <dt className="text-haze">{label}</dt>
      <dd className="min-w-0 break-words">
        <span className="font-semibold">{value}</span>
        {detail && <span className="block text-sm text-haze">{detail}</span>}
      </dd>
    </div>
  );
}

type Person = Pick<Teammate, "name" | "phone" | "rollNumber" | "branch" | "section">;

function PersonFields({ prefix, person, errors, self, onChange }: {
  prefix: string;
  person: Person;
  errors: Errors;
  /** Lets the browser fill in the person's own name and phone. */
  self?: boolean;
  onChange: (patch: Partial<Person>, field: string) => void;
}) {
  const id = (field: string) => prefix + field;
  return (
    <>
      <TextField id={id("name")} label="Full name" maxLength={100} autoComplete={self ? "name" : "off"} value={person.name} error={errors[id("name")]} onChange={(e) => onChange({ name: e.target.value }, "name")} />
      <TextField
        id={id("rollNumber")}
        label="Roll number"
        hint="For example, 24R11A6236"
        maxLength={20}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={person.rollNumber}
        error={errors[id("rollNumber")]}
        onChange={(e) => onChange({ rollNumber: e.target.value.toUpperCase() }, "rollNumber")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField id={id("branch")} label="Branch" value={person.branch} error={errors[id("branch")]} onChange={(e) => onChange({ branch: e.target.value }, "branch")}>
          <option value="" disabled>Choose a branch</option>
          {BRANCHES.map((branch) => <option key={branch}>{branch}</option>)}
        </SelectField>
        <TextField id={id("section")} label="Section" maxLength={10} autoComplete="off" autoCapitalize="characters" value={person.section} error={errors[id("section")]} onChange={(e) => onChange({ section: e.target.value.toUpperCase() }, "section")} />
      </div>
      <TextField
        id={id("phone")}
        label="Mobile number"
        type="tel"
        inputMode="numeric"
        autoComplete={self ? "tel-national" : "off"}
        value={person.phone}
        error={errors[id("phone")]}
        // Accepts a pasted +91 number by keeping its last ten digits.
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "");
          onChange({ phone: digits.length > 10 && digits.startsWith("91") ? digits.slice(2, 12) : digits.slice(0, 10) }, "phone");
        }}
      />
    </>
  );
}
