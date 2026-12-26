import Image from "next/image";
import Link from "next/link";
import Icon, { type IconName } from "@/components/ui/icons";
import { contact, socials } from "@/content/club";

const pages = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Members", href: "/members" },
  { label: "About", href: "/#about" },
];

const legal = [
  { label: "Refund policy", href: "/pages/refund-policy" },
  { label: "Terms and conditions", href: "/pages/terms-and-conditions" },
  { label: "Privacy policy", href: "/pages/privacy-policy" },
  { label: "Contact us", href: "/pages/contact" },
];

const contactClass =
  "flex min-h-14 items-center gap-3 rounded-xl border border-rule bg-raised/50 p-2.5 text-haze transition hover:border-orange/60 hover:text-paper";

export default function Footer() {
  return (
    <footer className="relative mt-auto overflow-clip bg-ink/80 pb-8 pt-16 sm:pt-20">
      <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-orange to-transparent" />
      <div className="absolute left-1/2 top-0 h-80 w-[40rem] max-w-full -translate-x-1/2 bg-[radial-gradient(closest-side_at_50%_0%,rgb(244_120_32/0.2),transparent)]" />

      <div className="page relative">
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1.5fr]">
          <div className="max-w-sm">
            <div className="flex items-center gap-4">
              <span className="grid size-13 place-items-center rounded-xl bg-white shadow-[0_0_1.6rem_rgb(244_120_32/0.5)]">
                <Image src="/club-mark.webp" alt="" width={35} height={40} className="h-10 w-auto" />
              </span>
              <p className="font-heading text-lg font-bold leading-tight">
                Cybersecurity Club<span className="block text-sm font-semibold tracking-[0.2em] text-haze">GCET</span>
              </p>
            </div>
            <p className="mt-6 text-haze">
              Empowering the next generation of cybersecurity professionals through education, practice, and community.
            </p>
            <ul className="mt-6 flex gap-3">
              {socials.map((item) => (
                <li key={item.href}>
                  <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} className="icon-tile">
                    <Icon name={item.label.toLowerCase() as IconName} className="size-5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <Links title="Links" icon="sparkles" items={pages} />
          <Links title="Legal" icon="shield" items={legal} />

          <div>
            <Title icon="mail">Contact</Title>
            <div className="mt-5 space-y-3">
              <a href={`mailto:${contact.email}`} className={contactClass}>
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper/5"><Icon name="mail" /></span>
                <span className="min-w-0 break-all text-sm">{contact.email}</span>
              </a>
              <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer" className={contactClass}>
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper/5"><Icon name="message-circle" /></span>
                <span className="text-sm">WhatsApp {contact.whatsappLabel}</span>
              </a>
              <p className="border-l-2 border-rule pl-3 text-sm text-haze">{contact.college}<br />{contact.address}</p>
            </div>
          </div>
        </div>

        <div className="glass-prominent mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 px-6 py-5 text-sm">
          <p className="text-haze">© {new Date().getFullYear()} Cybersecurity Club GCET. All rights reserved.</p>
          <p className="font-semibold tracking-wide text-[#D978B8]">Made with ♥ by S.S.S.Venkatesh</p>
        </div>
      </div>
    </footer>
  );
}

function Title({ icon, children }: { icon: IconName; children: string }) {
  return (
    <h2 className="flex items-center gap-2 text-sm uppercase tracking-widest!">
      <Icon name={icon} className="size-4 text-orange" />{children}
    </h2>
  );
}

function Links({ title, icon, items }: { title: string; icon: IconName; items: { label: string; href: string }[] }) {
  return (
    <div>
      <Title icon={icon}>{title}</Title>
      <ul className="mt-4">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="inline-flex min-h-10 items-center text-haze transition hover:translate-x-1 hover:text-paper">{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
