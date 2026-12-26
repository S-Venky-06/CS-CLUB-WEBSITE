export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api(?:\/v1)?$/, "");

/** Fired when the server rejects a sign-in that this browser thought was still good. */
export const SESSION_EXPIRED = "csclub:session-expired";

/** Attach credentials at call time, including during child components' first effects. */
export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : String(input), `${API_URL}/`);
  const base = new URL(`${API_URL}/`);
  const isApi = url.origin === base.origin && url.pathname.startsWith(`${base.pathname}api/`);
  if (!isApi) return fetch(input, init);

  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  if (typeof window !== "undefined" && !headers.has("Authorization")) {
    try {
      const token = window.localStorage.getItem("token");
      if (token) headers.set("Authorization", `Bearer ${token}`);
    } catch {
      // Cookie authentication remains available when browser storage is disabled.
    }
  }
  const response = await fetch(input, { credentials: "include", ...init, headers });
  if (response.status === 401 && typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
  return response;
}

/** The server could not be reached, or took too long. Whether it did the work is unknown. */
export class Unreachable extends Error {}

export interface ApiReply<T> {
  ok: boolean;
  status: number;
  message: string;
  data: T | null;
}

/** Calls the API and reads its reply. Throws only `Unreachable`, never for a refusal. */
export async function callApi<T>(
  path: string,
  { method = "GET", body, timeout = 30_000 }: { method?: string; body?: unknown; timeout?: number } = {},
): Promise<ApiReply<T>> {
  try {
    const response = await apiFetch(`${API_URL}/api/v1${path}`, {
      method,
      signal: AbortSignal.timeout(timeout),
      ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    const json = await response.json();
    return { ok: response.ok, status: response.status, message: json.message ?? "", data: json.data ?? null };
  } catch (error) {
    throw new Unreachable((error as Error).message);
  }
}
