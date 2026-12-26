"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";

/** For phones, which can't show a server's headers. */
export default function DoorReply() {
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  async function look() {
    setBusy(true);
    try {
      const response = await fetch("/challenge/door", { cache: "no-store" });
      setReply([`Status ${response.status}`, ...Array.from(response.headers, ([name, value]) => `${name}: ${value}`)].join("\n"));
    } catch {
      setReply("The door didn't answer. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-4">
      <Button variant="quiet" size="small" busy={busy} onClick={() => void look()}>Show me the headers</Button>
      <pre role="status" className="mt-3 max-w-full whitespace-pre-wrap break-all rounded-lg bg-ink p-3 font-mono text-sm text-paper empty:hidden">{reply}</pre>
    </div>
  );
}
