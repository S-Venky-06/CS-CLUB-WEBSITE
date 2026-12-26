import { editAdmin, loadAdmin } from "./admin-store";
import { callApi, Unreachable } from "./api";
import type { AdminRegistration } from "./registrations";

export interface Mark {
  registrationId: string;
  rollNumber: string;
  present: boolean;
}

export interface Unsaved {
  marks: ReadonlyMap<string, Mark>;
  /** Why the last attempt to save didn't work, if it didn't. */
  problem: string | null;
  /** Shown once when a mark couldn't be used at all. */
  notice: string | null;
}

/** Kept in the tab, so a refresh at the door doesn't lose marks. Holds no names. */
const STORAGE = "csclub.unsaved-attendance";
const BATCH = 100;
const FIRST_RETRY = 2_000;
const LAST_RETRY = 30_000;
const EMPTY: Unsaved = { marks: new Map(), problem: null, notice: null };

const listeners = new Set<() => void>();
let unsaved = EMPTY;
let timer: ReturnType<typeof setTimeout> | undefined;
let sending = false;
let retryIn = FIRST_RETRY;

export const markKey = (registrationId: string, rollNumber: string) => `${registrationId} ${rollNumber}`;

function set(next: Unsaved) {
  unsaved = next;
  try {
    if (next.marks.size > 0) sessionStorage.setItem(STORAGE, JSON.stringify([...next.marks.values()]));
    else sessionStorage.removeItem(STORAGE);
  } catch {
    // Storage is off; marks are still kept until the page closes.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeUnsaved(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const readUnsaved = () => unsaved;
export const readUnsavedOnServer = () => EMPTY;

function schedule(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(() => void save(), delay);
}

/** Shows at once, and is sent a moment later so that quick taps travel together. */
export function markAttendance(mark: Mark) {
  const marks = new Map(unsaved.marks);
  marks.set(markKey(mark.registrationId, mark.rollNumber), mark);
  set({ ...unsaved, marks, notice: null });
  if (!unsaved.problem) schedule(400);
}

function applySaved(saved: Mark[]) {
  editAdmin<AdminRegistration[]>("/admin/registrations", (registrations) =>
    registrations.map((registration) => {
      const mine = saved.filter((mark) => mark.registrationId === registration.registrationId);
      if (mine.length === 0) return registration;
      const present = new Set(registration.attendedMembers);
      for (const mark of mine) {
        if (mark.present) present.add(mark.rollNumber);
        else present.delete(mark.rollNumber);
      }
      return { ...registration, attendedMembers: [...present] };
    }),
  );
}

/** Saves waiting marks now. Sending one twice is harmless, so a lost reply is simply retried. */
export async function save() {
  clearTimeout(timer);
  if (sending || unsaved.marks.size === 0) return;
  const batch = [...unsaved.marks].slice(0, BATCH);

  const settle = (notice: string | null) => {
    const marks = new Map(unsaved.marks);
    // Someone may have been tapped again while this was on its way; that newer mark stays.
    for (const [key, mark] of batch) if (marks.get(key) === mark) marks.delete(key);
    set({ marks, problem: null, notice });
  };
  const retry = (problem: string) => {
    set({ ...unsaved, problem });
    schedule(retryIn);
    retryIn = Math.min(retryIn * 2, LAST_RETRY);
  };

  sending = true;
  try {
    const reply = await callApi<{ saved: Mark[]; unknown: Mark[] }>("/admin/attendance", {
      method: "POST",
      body: { marks: batch.map(([, mark]) => mark) },
      timeout: 20_000,
    });
    if (reply.ok && reply.data) {
      retryIn = FIRST_RETRY;
      applySaved(reply.data.saved);
      const unknown = reply.data.unknown.map((mark) => mark.rollNumber);
      settle(unknown.length > 0 ? `Not saved, because the sheet no longer lists them on that team: ${unknown.join(", ")}.` : null);
      if (unknown.length > 0) void loadAdmin("/admin/registrations");
      if (unsaved.marks.size > 0) schedule(400);
    } else if (reply.status === 401 || reply.status === 403) {
      // Trying again can't help until an admin signs in; the marks wait in this tab.
      set({ ...unsaved, problem: "Sign in again to save them." });
    } else {
      retry(reply.status === 429 ? "The server is busy." : "The server couldn't save them.");
    }
  } catch (error) {
    if (!(error instanceof Unreachable)) throw error;
    retry("There is no connection to the server.");
  } finally {
    sending = false;
  }
}

/** Picks up marks left by a refresh or an expired sign-in, and saves when the network returns. */
export function startSaving() {
  if (unsaved.marks.size === 0) {
    try {
      const saved: Mark[] = JSON.parse(sessionStorage.getItem(STORAGE) ?? "[]");
      if (saved.length > 0) set({ marks: new Map(saved.map((mark) => [markKey(mark.registrationId, mark.rollNumber), mark])), problem: null, notice: null });
    } catch {
      // Nothing readable was left behind.
    }
  }
  retryIn = FIRST_RETRY;
  void save();
  const online = () => void save();
  window.addEventListener("online", online);
  return () => window.removeEventListener("online", online);
}
