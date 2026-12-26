import { cache } from "react";
import { API_URL } from "@/lib/api";
import type { Announcement, ClubEvent, OpenEvent } from "@/lib/events";

/** Seconds before a page checks for new events and announcements. */
const REFRESH = 60;

/** Marks everything read here, so saving in the admin pages can refresh it at once. */
export const CLUB_DATA = "club-data";

/**
 * Reads public data while a page is being built, so it arrives inside the HTML.
 *
 * If a refresh fails on the live site this throws on purpose: Next.js then keeps serving
 * the last good page. During a build or in development it returns undefined instead.
 */
async function read<T>(path: string): Promise<T | undefined> {
  try {
    const response = await fetch(`${API_URL}/api/v1${path}`, {
      next: { revalidate: REFRESH, tags: [CLUB_DATA] },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return (await response.json()).data as T;
  } catch (error) {
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn(`Could not load ${path}:`, (error as Error).message);
    return undefined;
  }
}

/** The open event, null when there is none, or undefined when it could not be loaded. */
export const getOpenEvent = cache(() => read<OpenEvent | null>("/events/featured"));

/** Newest first. */
export const getPastEvents = async () =>
  ((await read<ClubEvent[]>("/events/past")) ?? []).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

export const getAnnouncements = async () => (await read<Announcement[]>("/announcements")) ?? [];
