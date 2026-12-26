import { callApi, Unreachable } from "@/lib/api";
import { isPublic, refreshWebsite } from "./website";

export type Sent<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

/** Saves something, and turns every kind of failure into a sentence for the screen. */
export async function send<T = unknown>(method: string, path: string, body?: unknown, timeout?: number): Promise<Sent<T>> {
  try {
    const reply = await callApi<T>(path, { method, body, timeout });
    if (!reply.ok) return { error: reply.message || "That didn't work. Try again." };
    if (isPublic(path)) void refreshWebsite();
    return { data: reply.data as T };
  } catch (error) {
    if (!(error instanceof Unreachable)) throw error;
    return { error: "We lost the connection, so this may or may not have been saved. Refresh the page to check before trying again." };
  }
}
