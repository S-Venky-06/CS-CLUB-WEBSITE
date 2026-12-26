"use client";

import { useState, type ReactNode } from "react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { SelectField } from "@/components/ui/Field";
import { editAdmin } from "@/lib/admin-store";
import { formatDayTime, isComplete } from "@/lib/events";
import { emailState, paymentState, type AdminRegistration, type Person } from "@/lib/registrations";
import { PresentButton } from "./CheckIn";
import { Status } from "./parts";
import { send } from "./send";
import { useToast } from "./Toast";

interface Props {
  registration: AdminRegistration | null;
  people: Person[];
  eventTitle: (eventId: string) => string;
  onMark: (person: Person, present: boolean) => void;
  onClose: () => void;
}

const patch = (registrationId: string, change: Partial<AdminRegistration>) =>
  editAdmin<AdminRegistration[]>("/admin/registrations", (all) =>
    all.map((item) => (item.registrationId === registrationId ? { ...item, ...change } : item)),
  );

export default function RegistrationDetails({ registration, people, eventTitle, onMark, onClose }: Props) {
  return (
    <Dialog open={registration !== null} onClose={onClose} title={registration ? registration.teamName || registration.name : ""} tall wide>
      {registration && (
        <div key={registration.registrationId} className="space-y-8">
          <section aria-label="People">
            <ul className="divide-y divide-rule">
              {people.map((person) => (
                <li key={person.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-4 first:pt-0">
                  <div className="min-w-0">
                    <p className="font-semibold">{person.name}{people.length > 1 && person.isLead && <span className="font-normal text-haze">, lead</span>}</p>
                    <p className="text-haze">{person.rollNumber}, {person.branch} {person.section}{person.isLead && registration.year && `, ${registration.year}`}</p>
                    <p className="flex flex-wrap gap-x-4">
                      {person.phone && <a href={`tel:${person.phone}`} className="flex min-h-8 items-center underline underline-offset-4">{person.phone}</a>}
                      {person.email && <a href={`mailto:${person.email}`} className="flex min-h-8 items-center break-all underline underline-offset-4">{person.email}</a>}
                    </p>
                  </div>
                  <PresentButton person={person} onMark={onMark} />
                </li>
              ))}
            </ul>
          </section>

          <Payment registration={registration} />
          <Email registration={registration} />

          <dl className="grid gap-x-6 gap-y-1 border-t border-rule pt-5 sm:grid-cols-[auto_1fr]">
            <Fact label="Event">{eventTitle(registration.eventId)}</Fact>
            <Fact label="Registered">{formatDayTime(registration.registeredAt)}</Fact>
            <Fact label="Registration ID">{registration.registrationId}</Fact>
            {registration.transactionId && <Fact label="Transaction ID">{registration.transactionId}</Fact>}
            {registration.otherComments && <Fact label="Comments">{registration.otherComments}</Fact>}
          </dl>
        </div>
      )}
    </Dialog>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="contents">
      <dt className="text-haze">{label}</dt>
      <dd className="mb-2 break-words sm:mb-0">{children}</dd>
    </div>
  );
}

const CHOICES = [["CONFIRMED", "Paid"], ["PENDING", "Not paid"], ["FREE", "Free"], ["FAILED", "Payment failed"]] as const;

function Payment({ registration }: { registration: AdminRegistration }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  const { label, tone } = paymentState(registration);

  async function save() {
    setBusy(true);
    setError("");
    const reply = await send("PUT", `/admin/registrations/${encodeURIComponent(registration.registrationId)}/payment-status`, { status: choice });
    setBusy(false);
    if (reply.error) return setError(reply.error);
    patch(registration.registrationId, { paymentStatus: choice! });
    setChoice(null);
    toast("Payment status changed.");
  }

  return (
    <section aria-labelledby="payment-heading" className="border-t border-rule pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="payment-heading" className="flex items-center gap-3 text-lg">Payment <Status tone={tone}>{label}</Status></h3>
        {choice === null && <Button variant="quiet" size="small" onClick={() => setChoice(registration.paymentStatus === "SUCCESS" ? "CONFIRMED" : registration.paymentStatus ?? "PENDING")}>Change</Button>}
      </div>
      {choice !== null && (
        <div className="mt-4 space-y-4 rounded-xl border border-rule bg-ink p-4">
          <SelectField
            id="payment-status"
            label="Payment status"
            value={choice}
            error={error}
            hint="This only changes the club's record. It doesn't take or refund money, and doesn't send an email."
            onChange={(event) => setChoice(event.target.value)}
          >
            {CHOICES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </SelectField>
          <div className="flex flex-wrap gap-3">
            <Button size="small" busy={busy} disabled={CHOICES.find(([value]) => value === choice)?.[1] === label} onClick={() => void save()}>Save payment status</Button>
            <Button variant="plain" size="small" disabled={busy} onClick={() => { setChoice(null); setError(""); }}>Cancel</Button>
          </div>
        </div>
      )}
    </section>
  );
}

function Email({ registration }: { registration: AdminRegistration }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  const { label, tone } = emailState(registration);
  const complete = isComplete(registration);

  async function resend() {
    setBusy(true);
    setError("");
    const reply = await send("POST", `/admin/registrations/${encodeURIComponent(registration.registrationId)}/resend-email`, undefined, 60_000);
    setBusy(false);
    if (reply.error) return setError(reply.error);
    patch(registration.registrationId, { emailStatus: "SENT" });
    toast(`Confirmation sent to ${registration.email}.`);
  }

  return (
    <section aria-labelledby="email-heading" className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5">
      <h3 id="email-heading" className="flex items-center gap-3 text-lg">Confirmation email <Status tone={tone}>{label}</Status></h3>
      {complete
        ? <Button variant="quiet" size="small" busy={busy} onClick={() => void resend()}>{registration.emailStatus ? "Send again" : "Send now"}</Button>
        : <p className="text-haze">Sent once payment is complete.</p>}
      {error && <p role="alert" className="w-full font-medium text-bad">{error}</p>}
    </section>
  );
}
