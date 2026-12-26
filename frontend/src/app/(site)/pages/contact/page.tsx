import type { Metadata } from "next";
import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { contact } from "@/content/club";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Email, WhatsApp and campus address of the Cybersecurity Club of GCET.",
};

const link = "sm:text-lg font-semibold text-orange-bright underline-offset-4 hover:underline";

export default function ContactPage() {
  return (
    <div className="page py-16 sm:py-20">
      <SectionHeading as="h1" label="Get in touch" title="Contact" accent="Us">
        Ask us anything about events, membership or our policies.
      </SectionHeading>
      <div className="mx-auto mt-12 grid max-w-5xl gap-5 sm:gap-6 md:grid-cols-2">
        <Card icon="mail" title="Email" note="We usually reply within 24 to 48 business hours.">
          <a href={`mailto:${contact.email}`} className={link}>{contact.email.split("@")[0]}<wbr />@{contact.email.split("@")[1]}</a>
        </Card>
        <Card icon="message-circle" title="WhatsApp" note={contact.whatsappName}>
          <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer" className={link}>{contact.whatsappLabel}</a>
        </Card>
        <Card icon="map-pin" title="On campus" note="For something urgent during an event, come to the registration desk.">
          <p className="font-semibold">{contact.college}<br />{contact.address}</p>
        </Card>
        <Card icon="shield" title="Who runs this website">
          <p>This website and its payment gateways are managed by <strong>S.S.S.Venkatesh</strong> on behalf of the Cybersecurity Club.</p>
        </Card>
      </div>
    </div>
  );
}

function Card({ icon, title, note, children }: { icon: IconName; title: string; note?: string; children: ReactNode }) {
  return (
    <section className="glass-card glass-line glass-lift flex gap-5 p-6 sm:p-8">
      <span className="grid size-13 shrink-0 place-items-center rounded-xl border border-orange/40 bg-orange/15 text-orange-bright"><Icon name={icon} className="size-6" /></span>
      <div className="min-w-0">
        <h2 className="mb-2 text-xl">{title}</h2>
        {children}
        {note && <p className="mt-2 text-haze">{note}</p>}
      </div>
    </section>
  );
}
