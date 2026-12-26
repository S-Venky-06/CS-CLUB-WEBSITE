import Link from "next/link";
import { contact, socials } from "@/content/club";

const legal = [
  { label: "Contact us", href: "/pages/contact" },
  { label: "Refund policy", href: "/pages/refund-policy" },
  { label: "Terms and conditions", href: "/pages/terms-and-conditions" },
  { label: "Privacy policy", href: "/pages/privacy-policy" },
];

const linkClass = "inline-flex min-h-9 items-center text-haze underline-offset-4 hover:text-paper hover:underline";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-rule bg-raised">
      <div className="page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-md space-y-2">
          <p className="text-lg font-bold font-stretch-110%">Cybersecurity Club of GCET</p>
          <p className="text-haze">{contact.college}<br />{contact.address}</p>
          <p className="flex flex-col items-start">
            <a href={`mailto:${contact.email}`} className={linkClass}>{contact.email}</a>
            <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>WhatsApp {contact.whatsappLabel}</a>
          </p>
        </div>
        <ul>
          {socials.map((item) => (
            <li key={item.href}><a href={item.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{item.label}</a></li>
          ))}
        </ul>
        <ul>
          {legal.map((item) => (
            <li key={item.href}><Link href={item.href} className={linkClass}>{item.label}</Link></li>
          ))}
        </ul>
      </div>
      <div className="page">
        <p className="border-t border-rule py-5 text-sm text-haze">
          © {new Date().getFullYear()} Cybersecurity Club GCET. Made by S.S.S.Venkatesh.
        </p>
      </div>
    </footer>
  );
}
