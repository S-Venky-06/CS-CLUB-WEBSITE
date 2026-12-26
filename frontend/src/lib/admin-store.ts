import { callApi, Unreachable } from "./api";

/**
 * What the admin pages have loaded, kept so that moving between pages shows it straight away.
 * It holds students' details, so it lives in memory only and is emptied on sign-out.
 */
const entries = new Map<string, unknown>();
const listeners = new Set<() => void>();
const loading = new Map<string, Promise<string | null>>();
let edits = 0;
let session = 0;

const notify = () => listeners.forEach((listener) => listener());

export function subscribeAdmin(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const readAdmin = <T,>(path: string) => entries.get(path) as T | undefined;

/** Changes loaded data to match something just saved, without fetching it all again. */
export function editAdmin<T>(path: string, change: (data: T) => T) {
  edits += 1;
  const data = readAdmin<T>(path);
  if (data === undefined) return;
  entries.set(path, change(data));
  notify();
}

export function clearAdmin() {
  session += 1;
  loading.clear();
  entries.clear();
  notify();
}

/** Resolves to null, or to a message saying why the data could not be loaded. */
export function loadAdmin(path: string): Promise<string | null> {
  const running = loading.get(path);
  if (running) return running;

  const sessionBefore = session;
  const request = (async () => {
    try {
      for (let attempt = 1; ; attempt += 1) {
        const editsBefore = edits;
        const reply = await callApi<unknown>(path);
        if (session !== sessionBefore) return null;
        if (!reply.ok) return reply.message || "This couldn't be loaded.";
        // If something was saved meanwhile, this reply may be from before it and would undo it on screen.
        if (edits === editsBefore || (!entries.has(path) && attempt === 3)) {
          entries.set(path, reply.data);
          notify();
          return null;
        }
        if (entries.has(path)) return null;
      }
    } catch (error) {
      if (!(error instanceof Unreachable)) throw error;
      return "We couldn't reach the server. Check your connection.";
    } finally {
      if (session === sessionBefore) loading.delete(path);
    }
  })();
  loading.set(path, request);
  return request;
}
