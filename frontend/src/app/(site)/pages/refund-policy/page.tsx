import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund and cancellation policy",
  description: "Refund and cancellation policy for Cybersecurity Club of GCET events.",
};

export default function RefundPolicyPage() {
  return (
    <div className="page py-12 sm:py-16">
      <article className="prose-club">
        <h1 className="text-4xl font-extrabold font-stretch-125%">Refund and cancellation policy</h1>
        {/* Change this date when the text below changes. */}
        <p className="mt-3 text-haze">Last updated: 26 September 2026</p>
        <section>
          <h2>1. General Refund Policy</h2>
          <p>
            The GCET Cybersecurity Club adheres to a strict <strong>NO REFUNDS</strong> policy for all event registrations, workshops, and memberships. Once a payment is successfully processed, it is considered final and non-refundable.
          </p>
        </section>
        <section>
          <h2>2. Exceptions (Organizer Cancellation)</h2>
          <p>
            The only exception to our no-refund policy is if an event is officially cancelled by the club organizers. In the rare event of a cancellation, registered participants will automatically receive a full refund to their original payment method within 5-7 business days.
          </p>
        </section>
        <section>
          <h2>3. Non-Transferability & Replacements</h2>
          <p>
            Registration IDs and tickets are strictly non-transferable. If a registered member is absent for an event, <strong>there will be no replacement allowed</strong> and their ticket cannot be given to another person.
          </p>
          <p>
            Exceptions to this non-transferability rule may only be granted with explicit, prior written permission from the Club President. Without this permission, the absentee&apos;s spot remains forfeit.
          </p>
        </section>
        <section>
          <h2>4. Failed Transactions</h2>
          <p>
            If money was debited from your account but the registration failed or was marked as pending, the amount will typically be reversed by your bank or the payment gateway (Cashfree) automatically within 3-5 business days. If the issue persists, please contact our support team.
          </p>
        </section>
        <section>
          <h2>5. Contact Information</h2>
          <p>
            For any inquiries regarding this policy or payment disputes, please reach out to us at:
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
