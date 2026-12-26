"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Stays visible below the scrolling content. */
  footer?: ReactNode;
  /** Fills the screen on phones. For forms, where every bit of height helps. */
  tall?: boolean;
  wide?: boolean;
}

/** Built on the browser's own dialog, which handles focus, Escape and the page behind it. */
export default function Dialog({ open, onClose, title, children, footer, tall, wide }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`dialog ${tall ? "dialog-tall" : ""} ${wide ? "dialog-wide" : ""}`}
    >
      {open && (
        <div className="flex max-h-[inherit] min-h-[inherit] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4 sm:px-6">
            <h2 id={titleId} className="text-xl">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 -mt-1 min-h-10 cursor-pointer rounded-lg px-2 font-medium text-haze hover:text-paper"
            >
              Close
            </button>
          </header>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
          {footer && <footer className="border-t border-rule px-5 py-4 sm:px-6">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
