export const dynamic = "force-static";

/** The third puzzle on /challenge: the page itself is boring, and the answer travels beside it. */
export function GET() {
  return new Response("Nobody's home.\n\nBut every reply from a server is more than the page you see. Something came along with this one.\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Club-Flag": "gcet{headers_talk_too}" },
  });
}
