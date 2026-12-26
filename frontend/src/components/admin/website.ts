/** Fired once the public pages show what was just saved. */
export const WEBSITE_UPDATED = "csclub:website-updated";

/** Saving any of these changes what visitors see. */
export const isPublic = (path: string) => /^\/admin\/(events|announcements|settings)\b/.test(path);

const PAGES = ["/", "/events", "/members", "/challenge", "/pages/contact", "/pages/privacy-policy", "/pages/refund-policy", "/pages/terms-and-conditions"];

/** Rebuilds the public pages. If any of this fails, they still catch up on their own within a couple of minutes. */
export async function refreshWebsite() {
  try {
    const reply = await fetch("/api/refresh", { method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` } });
    if (!reply.ok) return;
    // The first visit to each page starts its rebuild. Doing it here means no visitor sees the old one.
    await Promise.all(PAGES.map((page) => fetch(page, { cache: "no-store" })));
    await new Promise((done) => setTimeout(done, 3000));
    window.dispatchEvent(new Event(WEBSITE_UPDATED));
  } catch {
    // Nothing to tell the admin: their change is saved either way.
  }
}
