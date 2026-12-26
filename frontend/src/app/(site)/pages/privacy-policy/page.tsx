import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What the Cybersecurity Club of GCET website collects and how it is used.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="page py-12 sm:py-16">
      <article className="prose-club">
        <h1 className="text-4xl font-extrabold font-stretch-125%">Privacy policy</h1>
        {/* Change this date when the text below changes. */}
        <p className="mt-3 text-haze">Last updated: 26 September 2026</p>
        <section>
          <h2>1. Information We Collect</h2>
          <p>
            When you register for our events or join our club, we may collect personal information including, but not limited to, your Name, Email Address, Phone Number, College Roll Number, and academic details (Domain/Section). We may also collect authentication data when you log in via Google OAuth.
          </p>
        </section>
        <section>
          <h2>2. How We Use Your Information</h2>
          <p>
            The collected information is solely used for:
          </p>
          <ul>
            <li>Processing event registrations and payments.</li>
            <li>Sending event updates, certificates, and important announcements.</li>
            <li>Managing club memberships and tracking attendance.</li>
            <li>Improving our website and user experience.</li>
          </ul>
        </section>
        <section>
          <h2>3. Data Sharing & Security</h2>
          <p>
            Your privacy is our priority. <strong>We do not sell, trade, or rent your personal identification information to others.</strong> We may share necessary transaction details with our trusted payment gateway partner (Cashfree) strictly for the purpose of securely processing your payments.
          </p>
          <p>
            We adopt appropriate data collection, storage, and processing practices and security measures to protect against unauthorized access, alteration, or destruction of your personal information.
          </p>
        </section>
        <section>
          <h2>4. Third-Party Links</h2>
          <p>
            Our website may contain links to external sites (e.g., TryHackMe, HackTheBox, LinkedIn). We are not responsible for the privacy practices or the content of such websites.
          </p>
        </section>
        <section>
          <h2>5. Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, the practices of this site, or your dealings with this site, please contact us at:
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
