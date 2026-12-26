import { revalidateTag } from "next/cache";
import { API_URL } from "@/lib/api";
import { CLUB_DATA } from "@/lib/site-data";

/** Called after an admin saves, so the public pages rebuild now and not up to a minute later. */
export async function POST(request: Request) {
  const Authorization = request.headers.get("authorization");
  if (!Authorization) return Response.json({ refreshed: false }, { status: 401 });
  try {
    const reply = await fetch(`${API_URL}/api/v1/auth/me`, { headers: { Authorization }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
    const role = reply.ok ? (await reply.json()).data?.role : null;
    if (role !== "admin" && role !== "super_admin") return Response.json({ refreshed: false }, { status: 403 });
  } catch {
    return Response.json({ refreshed: false }, { status: 502 });
  }
  // "max" keeps serving the last good page while a new one is built, so a slow server never shows visitors an error.
  revalidateTag(CLUB_DATA, "max");
  return Response.json({ refreshed: true });
}
