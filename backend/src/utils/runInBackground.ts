import { waitUntil } from "@vercel/functions";

/**
 * Lets work finish after the response is sent. Without waitUntil, Vercel can freeze the
 * function as soon as it replies and silently drop the work. Outside Vercel it simply runs.
 */
export function runInBackground(work: Promise<unknown>): void {
  waitUntil(work.catch((error) => console.error("[BACKGROUND]", error)));
}
