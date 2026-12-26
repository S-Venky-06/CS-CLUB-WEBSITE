"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import Icon from "./icons";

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

/**
 * Fades a picture of the dialog away after it has closed. The real one goes at once, so the page
 * is usable straight away and nothing has to wait for the animation.
 */
function fadeCopy(dialog: HTMLDialogElement) {
  if (!dialog.open || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { left, top, width, height } = dialog.getBoundingClientRect();
  const scrolled = dialog.querySelector(".dialog-scroll")?.scrollTop ?? 0;
  const copy = document.createElement("div");
  copy.className = "dialog-leaving";
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  const box = document.createElement("div");
  box.className = dialog.className;
  Object.assign(box.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
  box.append(...dialog.cloneNode(true).childNodes);
  // A copied frame would load again, and copied IDs would clash with the page.
  box.querySelectorAll("iframe, script").forEach((element) => element.remove());
  box.querySelectorAll("[id], [name]").forEach((element) => { element.removeAttribute("id"); element.removeAttribute("name"); });
  // Typed text is copied along with its field, but a chosen option isn't.
  const chosen = dialog.querySelectorAll("select");
  box.querySelectorAll("select").forEach((field, i) => { field.value = chosen[i].value; });
  copy.append(box);
  document.body.append(copy);
  box.querySelector(".dialog-scroll")?.scrollTo(0, scrolled);
  setTimeout(() => copy.remove(), 220);
}

/** Its clean-up runs just before the browser removes the content, which is the last chance to copy it. */
function Content({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current?.closest("dialog");
    return () => { if (dialog) fadeCopy(dialog); };
  }, []);
  return <div ref={ref} className="flex max-h-[inherit] min-h-[inherit] flex-col">{children}</div>;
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
        <Content>
          <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4 sm:px-6">
            <h2 id={titleId} className="text-xl sm:text-2xl">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 -mt-1.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-haze transition hover:rotate-90 hover:bg-paper/10 hover:text-paper"
            >
              <Icon name="x" className="size-5" />
              <span className="sr-only">Close</span>
            </button>
          </header>
          <div className="dialog-scroll flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-5 sm:px-6">{children}</div>
          {footer && <footer className="border-t border-rule px-5 py-4 sm:px-6">{footer}</footer>}
        </Content>
      )}
    </dialog>
  );
}
