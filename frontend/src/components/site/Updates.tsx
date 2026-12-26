"use client";

import { useState, useSyncExternalStore } from "react";
import Dialog from "@/components/ui/Dialog";
import { formatDay, type Announcement } from "@/lib/events";

const READ = "read_announcements";
const CHANGED = "csclub:updates-read";

function subscribe(notify: () => void) {
  window.addEventListener(CHANGED, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(CHANGED, notify);
    window.removeEventListener("storage", notify);
  };
}

function readIds(): string {
  try {
    return localStorage.getItem(READ) ?? "[]";
  } catch {
    return "[]";
  }
}

export function useUnread(announcements: Announcement[]) {
  // Counts as read until the browser says otherwise, so nothing flashes while the page loads.
  const read = useSyncExternalStore(subscribe, readIds, () => null);
  return read === null ? 0 : announcements.filter((item) => !read.includes(JSON.stringify(item.announcementId))).length;
}

export function UnreadCount({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="grid min-w-6 place-items-center rounded-full bg-paper px-1.5 text-sm font-bold text-ink">
      {count}<span className="sr-only"> unread</span>
    </span>
  );
}

export default function Updates({ announcements, className = "" }: { announcements: Announcement[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const unread = useUnread(announcements);

  if (announcements.length === 0) return null;

  function show() {
    setOpen(true);
    try {
      localStorage.setItem(READ, JSON.stringify(announcements.map((item) => item.announcementId)));
    } catch {
      // Only affects the unread count.
    }
    window.dispatchEvent(new Event(CHANGED));
  }

  return (
    <>
      <button type="button" onClick={show} className={`min-h-11 cursor-pointer items-center gap-2 px-3 font-medium text-haze hover:text-paper ${className}`}>
        Updates
        <UnreadCount count={unread} />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Updates">
        <ul className="space-y-6">
          {announcements.map((item) => (
            <li key={item.announcementId}>
              <h3 className="text-lg">{item.title || "Announcement"}</h3>
              <p className="text-sm text-haze">
                {formatDay(item.createdAt)}
                {(item.type === "warning" || item.type === "urgent") && <strong className="text-bad">, important</strong>}
              </p>
              <p className="mt-2 whitespace-pre-line">{item.message}</p>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
