"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { editAdmin } from "@/lib/admin-store";
import type { AdminRegistration } from "@/lib/registrations";
import { send } from "./send";
import { useToast } from "./Toast";

/** The server sends a few per press, to stay within Google's and the mail service's limits. */
export default function ResendFailed({ onDone }: { onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function resend() {
    setBusy(true);
    const { data, error } = await send<{ sentIds: string[]; remaining: number; stopped: boolean }>(
      "POST", "/admin/registrations/resend-failed-emails", undefined, 120_000,
    );
    setBusy(false);
    if (!data) return toast(error, "problem");

    editAdmin<AdminRegistration[]>("/admin/registrations", (registrations) =>
      registrations.map((registration) => (data.sentIds.includes(registration.registrationId) ? { ...registration, emailStatus: "SENT" } : registration)),
    );
    const sent = `${data.sentIds.length} ${data.sentIds.length === 1 ? "email" : "emails"} sent.`;
    if (data.stopped) toast(`${sent} The mail service refused the next one, so ${data.remaining} are still waiting. Its daily limit may be used up.`, "problem");
    else if (data.remaining > 0) toast(`${sent} ${data.remaining} left. Press again to send more.`);
    else toast(sent);
    onDone?.();
  }

  return <Button variant="quiet" size="small" busy={busy} onClick={() => void resend()}>{busy ? "Sending" : "Resend failed emails"}</Button>;
}
