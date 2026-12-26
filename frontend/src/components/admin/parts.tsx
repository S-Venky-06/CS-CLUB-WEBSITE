"use client";

import { useState, type ReactNode } from "react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";

export function PageHead({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="max-w-2xl">
        <h1 className="text-3xl">{title}</h1>
        {children && <p className="mt-1.5 text-haze">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const tones = { ok: "border-ok/50 text-ok", bad: "border-bad/60 text-bad", wait: "border-line text-paper" };

export function Status({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded border px-2 text-sm font-semibold ${tones[tone]}`}>{children}</span>;
}

/** Stands in for a page's content until its data arrives, or says why it didn't. */
export function Loading({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return error ? (
    <div role="alert" className="max-w-xl rounded-lg border border-bad p-5">
      <p>{error}</p>
      <Button variant="quiet" size="small" className="mt-4" onClick={onRetry}>Try again</Button>
    </div>
  ) : (
    <p role="status" className="flex items-center gap-3 py-6 text-haze"><span className="spinner" aria-hidden="true" />Loading</p>
  );
}

/** Shown above older data when the latest couldn't be fetched. */
export function Stale({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-bad px-4 py-2">
      <p>{error} You&apos;re seeing what was loaded earlier.</p>
      <Button variant="plain" size="small" onClick={onRetry}>Try again</Button>
    </div>
  );
}

/** Long lists are drawn a page at a time, which keeps older phones quick. `resetOn` starts over. */
export function useFirst<T>(items: T[], size: number, resetOn: string) {
  const [state, setState] = useState({ resetOn, count: size });
  const count = state.resetOn === resetOn ? state.count : size;
  const more = items.length > count && (
    <Button variant="quiet" className="mt-5" onClick={() => setState({ resetOn, count: count + size })}>
      Show {Math.min(size, items.length - count)} more of {items.length}
    </Button>
  );
  return { shown: items.slice(0, count), more };
}

interface ConfirmProps {
  open: boolean;
  title: string;
  children: ReactNode;
  action: string;
  danger?: boolean;
  /** Resolves to an error message, or to nothing when it worked. */
  onConfirm: () => Promise<string | void>;
  onClose: () => void;
}

export function Confirm({ open, title, children, action, danger, onConfirm, onClose }: ConfirmProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    if (busy) return;
    setError(null);
    onClose();
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    const problem = await onConfirm();
    setBusy(false);
    if (problem) setError(problem);
    else onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      footer={
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="quiet" onClick={close} disabled={busy}>Go back</Button>
          <Button variant={danger ? "danger" : "main"} busy={busy} onClick={() => void confirm()}>{action}</Button>
        </div>
      }
    >
      <div className="space-y-3">{children}</div>
      {error && <p role="alert" className="mt-4 font-medium text-bad">{error}</p>}
    </Dialog>
  );
}
