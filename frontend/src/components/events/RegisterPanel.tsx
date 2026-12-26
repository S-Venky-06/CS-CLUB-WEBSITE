"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useAuth, type SessionUser } from "@/components/providers/AuthProvider";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/icons";
import { API_URL } from "@/lib/api";
import { loadDraft, loadOrder, startDraft, type Draft } from "@/lib/draft";
import { closedReason, formatPrice, isComplete, type OpenEvent, type Registration } from "@/lib/events";
import RegistrationForm from "./RegistrationForm";
import { useRegistration, type Notice } from "./useRegistration";

/** The one registration button. Its label always says what happens next. */
export default function RegisterPanel({ event }: { event: OpenEvent | null }) {
  const { user, loading, openSignIn } = useAuth();
  const { all, registration, phase, notice, justDone, setNotice, loadMine, pick, submit, checkPayment, checkLastPayment } =
    useRegistration(event?.eventId ?? null);
  const [form, setForm] = useState<{ start: Draft; atReview: boolean } | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  /** An order named in the address, still to be checked. */
  const [returned, setReturned] = useState<string | null>(null);

  // Closes registration on time even if the page has been open for a while.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(() => {
      tick();
      // Banking apps can send people back here with the order in the address.
      const orderId = new URLSearchParams(window.location.search).get("order_id");
      if (!orderId) return;
      setReturned(orderId);
      window.history.replaceState(null, "", window.location.pathname);
    }, 0);
    const timer = setInterval(tick, 30_000);
    // Wakes the server while the person reads, so their first click isn't the slow one.
    void fetch(`${API_URL}/api/v1/health`).catch(() => undefined);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const signedIn = Boolean(user);
  useEffect(() => {
    if (!returned || !signedIn) return;
    async function check(orderId: string) {
      setReturned(null);
      if (await checkPayment(orderId)) setShowDetails(true);
    }
    void check(returned);
  }, [returned, signedIn, checkPayment]);

  async function open(person: SessionUser) {
    if (!event) return;
    setNotice(null);
    let list = all;
    try {
      list ??= await loadMine();
    } catch {
      // Carry on: the server checks for an earlier registration again when this one is sent.
    }
    const current = pick(list);
    if (current && isComplete(current)) return setShowDetails(true);

    const previous = [...(list ?? [])].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))[0] ?? null;
    const draft = loadDraft(event.eventId, person.email) ?? startDraft(person.name, event.teamMin, current, previous);
    const teamSize = Math.min(event.teamMax, Math.max(event.teamMin, draft.teamSize));
    setForm({ start: { ...draft, teamSize }, atReview: Boolean(current) });
  }

  async function act(action: NonNullable<Notice["action"]>) {
    if (action === "sign-in") return openSignIn(() => setNotice(null));
    if (await checkLastPayment()) complete();
  }

  function complete() {
    setForm(null);
    setShowDetails(true);
  }

  const checking = phase === "checking" && !form;
  const waitingToSignIn = !loading && !user && returned;

  const reason = event && closedReason(event, now);
  const done = registration && isComplete(registration);
  const unpaid = registration && !done && registration.paymentStatus === "PENDING";
  // Someone with an unpaid attempt may still hold a place in an event that looks full.
  const holdsPlace = unpaid && event && event.placesLeft <= 0 && !closedReason({ ...event, placesLeft: 1 }, now);

  return (
    <div>
      {event && (
        <RegisterButton
          signedIn={signedIn}
          loading={loading || (signedIn && all === undefined)}
          done={Boolean(done)}
          unpaid={Boolean(unpaid)}
          reason={holdsPlace ? null : reason}
          price={formatPrice(event)}
          free={event.price === 0}
          onSignIn={() => openSignIn((person) => void open(person))}
          onOpen={() => user && void open(user)}
          onDetails={() => setShowDetails(true)}
        />
      )}

      <div role="status" aria-live="polite" className="empty:hidden">
        {checking && <p className="mt-4 text-haze">Checking your payment. This can take a few seconds.</p>}
        {waitingToSignIn && (
          <p className="mt-4">
            Sign in to see whether your payment went through.{" "}
            <button type="button" className="cursor-pointer font-semibold underline underline-offset-4" onClick={() => openSignIn()}>Sign in</button>
          </p>
        )}
        {notice && !form && !checking && (
          <p className="mt-4 max-w-prose text-bad">
            {notice.text}{" "}
            {notice.action && (
              <button type="button" className="cursor-pointer font-semibold text-paper underline underline-offset-4" onClick={() => void act(notice.action!)}>
                {notice.action === "sign-in" ? "Sign in" : "Check again"}
              </button>
            )}
          </p>
        )}
        {unpaid && !notice && !checking && !reason && (
          <p className="mt-4 text-haze">
            Your details are saved, but you haven&apos;t paid yet.{" "}
            {event && loadOrder(event.eventId) && (
              <button type="button" className="cursor-pointer font-semibold text-paper underline underline-offset-4" onClick={() => void act("check-payment")}>
                Already paid? Check again
              </button>
            )}
          </p>
        )}
      </div>

      {event && form && (
        <RegistrationForm
          event={event}
          user={user}
          start={form.start}
          atReview={form.atReview}
          phase={phase}
          notice={notice}
          onNoticeAction={(action) => void act(action)}
          onSubmit={(draft) => void submit(draft).then((ok) => ok && complete())}
          onClose={() => {
            setForm(null);
            setNotice(null);
          }}
        />
      )}

      <Dialog open={showDetails} onClose={() => setShowDetails(false)} title="You're registered">
        <Details registration={registration} email={user?.email ?? ""} fresh={justDone} />
      </Dialog>
    </div>
  );
}

function RegisterButton({ signedIn, loading, done, unpaid, reason, price, free, onSignIn, onOpen, onDetails }: {
  signedIn: boolean;
  loading: boolean;
  done: boolean;
  unpaid: boolean;
  reason: string | null;
  price: string;
  free: boolean;
  onSignIn: () => void;
  onOpen: () => void;
  onDetails: () => void;
}) {
  if (done) {
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="flex items-center gap-2 text-lg font-semibold text-ok"><Icon name="check" className="size-5" />You&apos;re registered</p>
        <Button variant="quiet" onClick={onDetails}>See your registration</Button>
      </div>
    );
  }
  if (reason) {
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button size="large" disabled aria-describedby="closed-reason">Register</Button>
        <p id="closed-reason">{reason}</p>
      </div>
    );
  }
  if (loading) return <Button size="large" busy className="w-full sm:w-auto">Checking your registration</Button>;
  if (!signedIn) return <Button size="large" className="w-full sm:w-auto" onClick={onSignIn}>Sign in to register</Button>;
  if (unpaid) return <Button size="large" className="w-full sm:w-auto" onClick={onOpen}>Finish payment</Button>;
  return (
    <Button size="large" className="w-full sm:w-auto" onClick={onOpen}>
      {free ? "Register for free" : `Register for ${price}`}
    </Button>
  );
}

function Details({ registration, email, fresh }: { registration: Registration | null; email: string; fresh: boolean }) {
  return (
    <div className="space-y-5">
      {fresh && <OpeningLock />}
      <p>
        {registration?.emailStatus === "FAILED"
          ? "Your place is confirmed, but the confirmation email didn't go out. Contact the club to get the details."
          : fresh
            ? `Your place is confirmed. We're emailing ${email} with the details and the WhatsApp group link. If it isn't there in a few minutes, look in spam.`
            : `Your place is confirmed. The details and the WhatsApp group link are in the email sent to ${email}.`}
      </p>
      {registration && (
        <dl className="divide-y divide-rule border-y border-rule">
          <Detail label="Registration ID" value={registration.registrationId} />
          {registration.teamName && <Detail label="Team" value={registration.teamName} />}
          <Detail label={registration.teamSize > 1 ? "Leader" : "Name"} value={`${registration.name}, ${registration.rollNumber}`} />
          {registration.teamMembers?.map((mate) => (
            <Detail key={mate.rollNumber} label="Teammate" value={`${mate.name}, ${mate.rollNumber}`} />
          ))}
        </dl>
      )}
    </div>
  );
}

/** The home page's lock, opening for someone who just got their place. */
function OpeningLock() {
  return (
    <div className="relative mx-auto -mb-2 -mt-4 size-52 bg-[radial-gradient(closest-side,rgb(244_120_32/0.28),transparent)]" aria-hidden="true">
      <Image src="/lock/open-down.webp" alt="" fill loading="eager" sizes="13rem" className="unlock-open" />
      <Image src="/lock/closed.webp" alt="" fill loading="eager" sizes="13rem" className="unlock-closed" />
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-x-3 py-2.5 sm:grid-cols-[9rem_1fr]">
      <dt className="text-haze">{label}</dt>
      <dd className="break-words font-medium">{value}</dd>
    </div>
  );
}
