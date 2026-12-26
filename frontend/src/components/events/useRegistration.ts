"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiReply, Unreachable, callApi } from "@/lib/api";
import { openCheckout } from "@/lib/checkout";
import { forgetDrafts, loadOrder, saveOrder, toRequest, type Draft } from "@/lib/draft";
import { isComplete, type Registration } from "@/lib/events";

/** What the page is waiting for, if anything. */
export type Phase = "idle" | "saving" | "paying" | "checking";

export interface Notice {
  text: string;
  /** What the person can do about it, offered as a button. */
  action?: "check-payment" | "sign-in";
}

interface OrderReply {
  registrationId: string;
  paymentStatus?: string;
  paymentSessionId?: string;
  orderId?: string;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Everything about one person's registration for one event: loading, submitting and paying. */
export function useRegistration(eventId: string | null) {
  const { user } = useAuth();
  const email = user?.email ?? null;
  // Undefined while loading, null if it could not be loaded.
  const [mine, setMine] = useState<Registration[] | null | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>("idle");
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Set once a registration is completed on this visit. */
  const [justDone, setJustDone] = useState(false);

  const loadMine = useCallback(async (): Promise<Registration[]> => {
    const reply = await callApi<Registration[]>("/registrations/me");
    if (!reply.ok) throw new Unreachable(reply.message);
    setMine(reply.data ?? []);
    return reply.data ?? [];
  }, []);

  const pick = useCallback(
    (list: Registration[] | null | undefined, id: string | null = eventId) => {
      const here = list?.filter((item) => item.eventId === id) ?? [];
      return here.find(isComplete) ?? here[0] ?? null;
    },
    [eventId],
  );

  useEffect(() => {
    if (!email) return;
    let current = true;
    callApi<Registration[]>("/registrations/me")
      .then((reply) => (reply.ok ? (reply.data ?? []) : null))
      .catch(() => null) // The server repeats every check when someone registers.
      .then((list) => current && setMine(list));
    return () => {
      current = false;
      setMine(undefined);
    };
  }, [email]);

  const finish = useCallback(async () => {
    forgetDrafts();
    setNotice(null);
    setJustDone(true);
    await loadMine().catch(() => undefined);
  }, [loadMine]);

  /** Asks the server whether an order has been paid. Retries, because the money may already have moved. */
  const checkPayment = useCallback(
    async (orderId: string): Promise<boolean> => {
      setPhase("checking");
      setNotice(null);
      try {
        let reply: ApiReply<{ orderStatus: string }> | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          if (attempt > 0) await pause(2000);
          reply = await callApi<{ orderStatus: string }>("/payments/verify", { method: "POST", body: { orderId } }).catch(() => null);
          if (reply && reply.status < 500) break;
        }
        if (reply?.status === 401) {
          setNotice({ text: "Your sign-in has expired. Sign in again to see your payment.", action: "sign-in" });
        } else if (reply?.ok && reply.data?.orderStatus === "PAID") {
          await finish();
          return true;
        } else if (reply?.ok && reply.data?.orderStatus === "AMOUNT_MISMATCH") {
          setNotice({ text: reply.message });
        } else if (reply?.ok) {
          setNotice({
            text: "Payment isn't complete yet. If money has left your account, wait a minute and check again before paying a second time.",
            action: "check-payment",
          });
        } else {
          setNotice({
            text: "We couldn't check your payment. If money has left your account, don't pay again. Check again when your connection is better.",
            action: "check-payment",
          });
        }
        return false;
      } finally {
        setPhase("idle");
      }
    },
    [finish],
  );

  /** Registers, and takes payment if the event has a price. Resolves to true once it is complete. */
  const submit = useCallback(
    async (draft: Draft): Promise<boolean> => {
      if (!eventId) return false;
      setPhase("saving");
      setNotice(null);
      try {
        const reply = await callApi<OrderReply>("/payments/create-order", { method: "POST", body: toRequest(eventId, draft) });
        if (reply.status === 401) {
          setNotice({ text: "Your sign-in has expired. Your answers are saved.", action: "sign-in" });
          return false;
        }
        if (!reply.ok || !reply.data) {
          setNotice({ text: reply.message || "That didn't work. Try again." });
          if (reply.status === 409) await loadMine();
          return false;
        }
        if (reply.data.paymentStatus === "FREE") {
          await finish();
          return true;
        }

        const { paymentSessionId, orderId } = reply.data;
        if (!paymentSessionId || !orderId) {
          setNotice({ text: "The payment couldn't be started. Try again." });
          return false;
        }
        saveOrder(eventId, orderId);
        setPhase("paying");
        let outcome;
        try {
          outcome = await openCheckout(paymentSessionId);
        } catch {
          setNotice({ text: "The payment page didn't load. Your details are saved, so check your connection and try again." });
          return false;
        }
        return outcome === "redirecting" ? false : await checkPayment(orderId);
      } catch (error) {
        if (!(error instanceof Unreachable)) throw error;
        // The reply was lost, but the server may have finished. Look before saying it failed.
        const found = pick(await loadMine().catch(() => undefined));
        if (found && isComplete(found)) {
          await finish();
          return true;
        }
        setNotice({ text: "We couldn't reach the server. Your answers are saved, and it's safe to try again." });
        return false;
      } finally {
        setPhase("idle");
      }
    },
    [eventId, checkPayment, finish, loadMine, pick],
  );

  const checkLastPayment = useCallback(async () => {
    const orderId = eventId && loadOrder(eventId);
    return orderId ? checkPayment(orderId) : false;
  }, [eventId, checkPayment]);

  return {
    all: mine,
    registration: pick(mine),
    phase,
    notice,
    justDone,
    setNotice,
    loadMine,
    pick,
    submit,
    checkPayment,
    checkLastPayment,
  };
}
