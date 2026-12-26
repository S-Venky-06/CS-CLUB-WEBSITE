"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import Button from "@/components/ui/Button";
import { DDMM_URL } from "@/content/club";
import type { Announcement } from "@/lib/events";
import Updates, { UnreadCount, useUnread } from "./Updates";

const links = [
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
  const unread = useUnread(announcements);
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

  const linkClass = (href: string) =>
    `flex min-h-11 items-center px-3 font-medium underline-offset-8 hover:underline ${
      pathname === href ? "text-paper underline decoration-orange decoration-2" : "text-haze hover:text-paper"
    }`;

  const close = () => setMenuOpen(false);

  const navigation = (
    <>
      {links.map((link) => (
        <Link key={link.href} href={link.href} onClick={close} aria-current={pathname === link.href ? "page" : undefined} className={linkClass(link.href)}>
          {link.label}
        </Link>
      ))}
      <a href={DDMM_URL} target="_blank" rel="noopener noreferrer" onClick={close} className={linkClass(DDMM_URL)}>Team DDMM</a>
      {isAdmin && <Link href="/dashboard" onClick={close} className={linkClass("/dashboard")}>Admin</Link>}
    </>
  );

  return (
    <header ref={header} className={`sticky top-0 z-30 border-b transition-colors duration-300 ${pathname === "/" ? "-mb-[65px]" : ""} ${floating ? "border-transparent" : "border-rule bg-ink"}`}>
      <div className={`${pathname === "/" ? "wide" : "page"} flex min-h-16 items-center gap-2`}>
        <a href="https://www.gcet.edu.in" target="_blank" rel="noopener noreferrer" aria-label="GCET college website" className="shrink-0 rounded bg-white p-0.5">
          <Image src="/college-mark.webp" alt="" width={32} height={36} className="h-9 w-auto" />
        </a>
        <Link href="/" onClick={close} className="flex min-h-11 min-w-0 items-center gap-2.5 px-1.5">
          <Image src="/club-mark.webp" alt="" width={35} height={40} className="h-10 w-auto" priority />
          <span className="whitespace-nowrap text-sm font-bold leading-tight sm:text-base sm:font-stretch-110%">
            Cybersecurity Club<span className="block font-medium text-haze sm:text-sm">GCET</span>
          </span>
        </Link>

        <nav aria-label="Main" className="ml-auto hidden items-center lg:flex">{navigation}</nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          <Updates announcements={announcements} className="hidden lg:flex" />
          <div className="hidden lg:block">
            {user ? (
              <Account name={user.name} onSignOut={() => void logout()} />
            ) : (
              <Button variant="quiet" size="small" disabled={loading} onClick={() => openSignIn()}>Sign in</Button>
            )}
          </div>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 font-semibold hover:bg-violet/40 lg:hidden"
          >
            {menuOpen ? "Close" : "Menu"}
            {!menuOpen && <UnreadCount count={unread} />}
          </button>
        </div>
      </div>

      <div id="phone-menu" hidden={!menuOpen} className="border-t border-rule lg:hidden">
        <nav aria-label="Main" className="page flex flex-col py-3 *:px-1.5 *:text-lg">
          {navigation}
          <div><Updates announcements={announcements} className="-ml-3 flex text-lg" /></div>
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
      <span className="max-w-40 truncate text-haze" title={name}>{name}</span>
      <Button variant="quiet" size="small" onClick={onSignOut}>Sign out</Button>
    </div>
  );
}
