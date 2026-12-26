"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/icons";
import { DDMM_URL } from "@/content/club";
import type { Announcement } from "@/lib/events";
import { direction } from "./PageTransition";
import Updates from "./Updates";

const links = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Members", href: "/members" },
  { label: "About", href: "/#about" },
];

function onScroll(notify: () => void) {
  window.addEventListener("scroll", notify, { passive: true });
  return () => window.removeEventListener("scroll", notify);
}
const nearTop = () => window.scrollY < window.innerHeight * 0.35;

export default function Header({ announcements }: { announcements: Announcement[] }) {
  const { user, loading, logout, openSignIn } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  // On the home page the header floats over the lock, and turns solid once scrolling starts.
  const floating = useSyncExternalStore(onScroll, nearTop, () => true) && pathname === "/" && !menuOpen;
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    const onPress = (event: PointerEvent) => !header.current?.contains(event.target as Node) && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  const pages = [...links, ...(isAdmin ? [{ label: "Admin", href: "/dashboard" }] : [])];

  return (
    <header
      ref={header}
      className={`site-header sticky top-0 z-30 h-16 border-b transition-colors duration-300 lg:h-20 ${pathname === "/" ? "-mb-16 lg:-mb-20" : ""} ${
        floating ? "border-transparent" : "border-rule bg-ink/90 shadow-[0_0.25rem_2rem_rgb(0_0_0/0.5)] backdrop-blur-md"
      }`}
    >
      <div className="page flex h-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <a href="https://www.gcet.edu.in" target="_blank" rel="noopener noreferrer" aria-label="GCET college website" className="grid size-11 shrink-0 place-items-center rounded-xl bg-white transition-shadow hover:shadow-[0_0_1rem_rgb(178_58_135/0.6)]">
            <Image src="/college-mark.webp" alt="" width={32} height={36} className="h-9 w-auto" />
          </a>
          <Link href="/" onClick={close} className="group flex min-h-11 min-w-0 items-center gap-2.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white transition-shadow group-hover:shadow-[0_0_1rem_rgb(244_120_32/0.6)]">
              <Image src="/club-mark.webp" alt="" width={32} height={36} className="h-9 w-auto" loading="eager" />
            </span>
            <span className="font-heading text-sm font-bold leading-tight max-[22rem]:sr-only sm:text-base">Cybersecurity Club</span>
          </Link>
        </div>

        <nav aria-label="Main" className="hidden items-center gap-1 rounded-2xl border border-rule bg-raised/60 p-1.5 lg:flex">
          {pages.map((link) => {
            const here = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                transitionTypes={direction(pages, pathname, link.href)}
                aria-current={here ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-xl px-4.5 text-[0.9375rem] font-semibold transition ${here ? "menu-here btn-glow" : "text-haze hover:bg-paper/5 hover:text-paper"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <a href={DDMM_URL} target="_blank" rel="noopener noreferrer" className="hidden min-h-11 items-center gap-1.5 rounded-xl border border-orange/45 bg-orange/15 px-3.5 text-sm font-bold text-orange-bright transition hover:bg-orange hover:text-ink lg:flex">
            DDMM CTF <Icon name="external-link" className="size-3.5" />
          </a>
          <Updates announcements={announcements} />
          <div className="hidden lg:block">
            {user ? (
              <Account name={user.name} onSignOut={() => void logout()} />
            ) : (
              <Button variant="quiet" className="rounded-full!" disabled={loading} onClick={() => openSignIn()}>Sign in</Button>
            )}
          </div>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="grid size-11 cursor-pointer place-items-center rounded-xl border border-rule bg-raised/60 text-paper lg:hidden"
          >
            <Icon name={menuOpen ? "x" : "menu"} className={`size-5 ${menuOpen ? "text-orange" : ""}`} />
            <span className="sr-only">{menuOpen ? "Close" : "Menu"}</span>
          </button>
        </div>
      </div>

      <div id="phone-menu" hidden={!menuOpen} className="drop-in border-y border-rule bg-ink lg:hidden">
        <nav aria-label="Main" className="page flex flex-col gap-1.5 py-4">
          {pages.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              transitionTypes={direction(pages, pathname, link.href)}
              aria-current={pathname === link.href ? "page" : undefined}
              className={`font-heading flex min-h-13 items-center rounded-xl px-4 text-xl font-bold ${pathname === link.href ? "btn-glow" : "active:bg-raised"}`}
            >
              {link.label}
            </Link>
          ))}
          <a href={DDMM_URL} target="_blank" rel="noopener noreferrer" onClick={close} className="font-heading flex min-h-13 items-center gap-2 rounded-xl px-4 text-xl font-bold text-orange-bright">
            DDMM CTF <Icon name="external-link" className="size-4" />
          </a>
        </nav>
        <div className="page border-t border-rule py-4">
          {user ? (
            <Account name={user.name} onSignOut={() => { close(); void logout(); }} />
          ) : (
            <Button variant="quiet" className="w-full" disabled={loading} onClick={() => { close(); openSignIn(); }}>Sign in</Button>
          )}
        </div>
      </div>
    </header>
  );
}

function Account({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="max-w-32 truncate text-haze" title={name}>{name}</span>
      <Button variant="quiet" size="small" onClick={onSignOut}>Sign out</Button>
    </div>
  );
}
