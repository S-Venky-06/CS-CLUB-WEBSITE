import type { Metadata } from "next";
import { contact } from "@/content/club";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Email, WhatsApp and campus address of the Cybersecurity Club of GCET.",
};

export default function ContactPage() {
  return (
    <div className="page py-12 sm:py-16">
      <article className="prose-club">
        <h1 className="text-4xl font-extrabold font-stretch-125%">Contact us</h1>
        <p className="mt-5 text-lg text-haze">Ask us anything about events, membership or our policies.</p>
        <section>
          <h2>Email</h2>
          <p><a href={`mailto:${contact.email}`}>{contact.email}</a></p>
          <p className="text-haze">We usually reply within 24 to 48 business hours.</p>
        </section>
        <section>
          <h2>WhatsApp</h2>
          <p><a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer">{contact.whatsappLabel}</a></p>
          <p className="text-haze">{contact.whatsappName}</p>
        </section>
        <section>
          <h2>On campus</h2>
          <p>{contact.college}<br />{contact.address}</p>
          <p className="text-haze">For something urgent during an event, come to the registration desk.</p>
        </section>
        <section>
          <h2>Who runs this website</h2>
          <p>This website and its payment gateways are managed by <strong>S.S.S.Venkatesh</strong> on behalf of the Cybersecurity Club.</p>
        </section>
      </article>
    </div>
  );
}
