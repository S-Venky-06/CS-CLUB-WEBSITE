import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "Terms and conditions for taking part in Cybersecurity Club of GCET events.",
};

export default function TermsPage() {
  return (
    <div className="page py-12 sm:py-16">
      <article className="prose-club">
        <h1 className="text-4xl font-extrabold font-stretch-125%">Terms and conditions</h1>
        {/* Change this date when the text below changes. */}
        <p className="mt-3 text-haze">Last updated: 26 September 2026</p>
        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>
            By registering for events, workshops, or activities organized by the GCET Cybersecurity Club, you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, you should not register for our events.
          </p>
        </section>
        <section>
          <h2>2. Code of Conduct</h2>
          <p>
            All participants must strictly adhere to the club&apos;s code of conduct. We promote ethical hacking and cybersecurity education. Any malicious activity, unauthorized testing, or inappropriate behavior during club events will result in immediate expulsion without refund and possible disciplinary action by the college.
          </p>
        </section>
        <section>
          <h2>3. Registration & Payments</h2>
          <p>
            Registrations are subject to availability and capacity limits. Payments made for event registrations are securely processed through our authorized payment gateway (Cashfree). You are responsible for ensuring that all details provided during registration are accurate.
          </p>
          <p>
            Please refer to our <Link href="/pages/refund-policy">Refund Policy</Link> regarding cancellations and transferability of registrations.
          </p>
        </section>
        <section>
          <h2>4. Intellectual Property</h2>
          <p>
            All materials, slides, code repositories, and resources shared during club events are the intellectual property of the GCET Cybersecurity Club or the respective speakers. They may not be redistributed or used for commercial purposes without explicit permission.
          </p>
        </section>
        <section>
          <h2>5. Modification of Terms</h2>
          <p>
            The club reserves the right to modify these terms at any time. Any changes will be posted on this page. Your continued participation in club activities following the posting of changes constitutes your acceptance of those changes.
          </p>
        </section>
        <section>
          <h2>6. Contact Us</h2>
          <p>
            If you have any questions about these Terms & Conditions, please contact us at:
            <br />
            <a href="mailto:cybersecurityclub@gcet.edu.in">cybersecurityclub@gcet.edu.in</a>
            <br />
            Or WhatsApp Dhanush (President, CS Club): <a href="https://wa.me/919866930336" target="_blank" rel="noopener noreferrer">+91 98669 30336</a>
          </p>
        </section>
      </article>
    </div>
  );
}
