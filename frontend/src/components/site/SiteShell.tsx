import type { ReactNode } from "react";
import { closedReason } from "@/lib/events";
import { getAnnouncements, getOpenEvent } from "@/lib/site-data";
import Background from "./Background";
import EventBar from "./EventBar";
import Footer from "./Footer";
import Header from "./Header";
import PauseAway from "./PauseAway";

/** The header and footer around every public page. */
export default async function SiteShell({ children }: { children: ReactNode }) {
  const [event, announcements] = await Promise.all([getOpenEvent(), getAnnouncements()]);
  return (
    <>
      <Background />
      <PauseAway />
      <Header announcements={announcements} />
      {event && !closedReason(event, null) && <EventBar title={event.title} />}
      <main id="main-content">{children}</main>
      <Footer />
    </>
  );
}
