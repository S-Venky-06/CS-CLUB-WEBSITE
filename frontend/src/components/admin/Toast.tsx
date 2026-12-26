"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Tone = "done" | "problem";
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

/** Says what just happened. Problems stay until closed, so they can be read. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const box = useRef<HTMLDivElement>(null);

  const show = useCallback((message: string, tone: Tone = "done") => {
    clearTimeout(timer.current);
    setToast({ message, tone });
    if (tone === "done") timer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // A popover is drawn above open dialogs, which nothing else on the page can be.
  useEffect(() => {
    if (!toast || !box.current?.showPopover) return;
    if (box.current.matches(":popover-open")) box.current.hidePopover();
    box.current.showPopover();
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <p role="status" className="sr-only">{toast?.message}</p>
        {toast && (
          <div ref={box} popover="manual" className={`toast fixed inset-x-4 bottom-4 top-auto z-50 mx-auto flex w-fit max-w-lg items-center gap-3 rounded-xl border-2 bg-paper py-2 pl-4 pr-2 font-medium text-ink ${toast.tone === "problem" ? "border-bad" : "border-ok"}`}>
            <p aria-hidden="true">{toast.message}</p>
            <button type="button" onClick={() => setToast(null)} className="min-h-10 shrink-0 cursor-pointer rounded px-2 font-semibold underline underline-offset-4 focus-visible:outline-ink">
              Close
            </button>
          </div>
        )}
    </ToastContext.Provider>
  );
}
