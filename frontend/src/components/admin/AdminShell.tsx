"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import PageTransition from "@/components/site/PageTransition";
import Button, { buttonClass } from "@/components/ui/Button";
import { readUnsaved, readUnsavedOnServer, save, startSaving, subscribeUnsaved } from "@/lib/attendance";
import { ToastProvider } from "./Toast";
import { WEBSITE_UPDATED } from "./website";

// Each icon is one drawing from Lucide (ISC licence), kept here so the public pages don't download them.
const links = [
  { label: "Overview", href: "/dashboard", icon: "M4 3h5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM15 3h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM15 12h5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM4 16h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z" },
  { label: "Check-in", href: "/dashboard/check-in", icon: "m16 11 2 2 4-4M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0" },
  { label: "Registrations", href: "/dashboard/registrations", icon: "M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01" },
  { label: "Events", href: "/dashboard/events", icon: "M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 10h18" },
  { label: "Announcements", href: "/dashboard/announcements", icon: "M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14M8 6v8" },
  { label: "Members", href: "/dashboard/members", superAdmin: true, icon: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0" },
  { label: "Settings", href: "/dashboard/settings", icon: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0" },
  { label: "Activity", href: "/dashboard/activity", icon: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const { user, loading, logout, openSignIn } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  useEffect(() => (isAdmin ? startSaving() : undefined), [isAdmin]);

  // Forgets the public pages this browser already loaded, so "Go to the website" shows the change.
  useEffect(() => {
    const forget = () => router.refresh();
    window.addEventListener(WEBSITE_UPDATED, forget);
    return () => window.removeEventListener(WEBSITE_UPDATED, forget);
  }, [router]);

  if (!user && loading) {
    return (
      <Notice title="Admin">
        <p role="status" className="flex items-center gap-3 text-haze"><span className="spinner" aria-hidden="true" />Checking your sign-in</p>
      </Notice>
    );
  }
  if (!user) {
    return (
      <Notice title="Sign in to continue">
        <p className="text-haze">These pages are for the club&apos;s admins.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => openSignIn()}>Sign in with Google</Button>
          <Link href="/" className={buttonClass("quiet")}>Go to the website</Link>
        </div>
      </Notice>
    );
  }
  if (!isAdmin) {
    return (
      <Notice title="This account isn't an admin">
        <p className="text-haze">You&apos;re signed in as <strong className="break-all text-paper">{user.email}</strong>. Ask a super admin to give this address access, or use another account.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => void logout().then(() => openSignIn())}>Use another account</Button>
          <Link href="/" className={buttonClass("quiet")}>Go to the website</Link>
        </div>
      </Notice>
    );
  }

  const shown = links.filter((link) => !link.superAdmin || user.role === "super_admin");
  const isCurrent = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  return (
    <ToastProvider>
      <div className="backdrop backdrop-still" aria-hidden="true" />
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <header className="admin-header sticky top-0 z-30 border-b border-rule bg-[#0D0915] lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="flex min-h-full flex-col">
            <div className="flex min-h-16 items-center justify-between gap-3 px-4 lg:pt-5">
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center gap-2.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white shadow-[0_0_1.2rem_rgb(244_120_32/0.35)]">
                  <Image src="/club-mark.webp" alt="" width={32} height={36} className="h-9 w-auto" loading="eager" />
                </span>
                <span className="font-heading font-bold leading-tight">Club admin</span>
              </Link>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="admin-menu"
                onClick={() => setMenuOpen(!menuOpen)}
                className="min-h-11 cursor-pointer rounded-xl border border-rule bg-raised/60 px-4 font-semibold hover:border-orange lg:hidden"
              >
                {menuOpen ? "Close" : "Menu"}
              </button>
            </div>
            <div id="admin-menu" className={`${menuOpen ? "flex" : "hidden"} max-h-[calc(100dvh-4rem)] flex-1 flex-col overflow-y-auto px-3 pb-4 lg:flex lg:max-h-none`}>
              <nav aria-label="Admin">
                <ul className="space-y-1 lg:mt-5">
                  {shown.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={isCurrent(link.href) ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 font-semibold transition ${isCurrent(link.href) ? "admin-here btn-glow" : "text-haze hover:bg-raised hover:text-paper"}`}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4.5 shrink-0"><path d={link.icon} /></svg>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="mt-4 border-t border-rule px-3 pt-4 lg:mt-auto">
                <Link href="/" className="flex min-h-10 items-center text-haze underline-offset-4 hover:text-paper hover:underline">Go to the website</Link>
                <p className="mt-2 truncate font-medium" title={user.email}>{user.name}</p>
                <p className="text-sm text-haze">{user.role === "super_admin" ? "Super admin" : "Admin"}</p>
                <Button variant="quiet" size="small" className="mt-3 w-full" onClick={() => void logout()}>Sign out</Button>
              </div>
            </div>
          </div>
        </header>
        <main id="main-content" className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pt-9">
          <UnsavedBar />
          <PageTransition quick>{children}</PageTransition>
        </main>
      </div>
    </ToastProvider>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main id="main-content" className="page grid flex-1 place-items-center py-16">
      <div className="backdrop" aria-hidden="true" />
      <div className="isolate w-full max-w-lg">
        <div className="glass-prominent glass-halo p-6 sm:p-10">
          <Image src="/lock/closed.webp" alt="" width={900} height={900} sizes="8rem" loading="eager" className="-ml-4 -mt-4 mb-2 h-auto w-32" />
          <h1 className="mb-3 text-3xl">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

/** Follows the admin to every page while attendance is still waiting to be saved. */
function UnsavedBar() {
  const { marks, problem, notice } = useSyncExternalStore(subscribeUnsaved, readUnsaved, readUnsavedOnServer);
  const count = marks.size;

  useEffect(() => {
    if (count === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [count]);

  // A normal save takes a moment; the bar only appears once something is in the way.
  if (!(count > 0 && problem) && !notice) return null;
  return (
    <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-bad bg-raised px-4 py-2">
      <p>
        {notice ?? <><strong>{count} attendance {count === 1 ? "mark" : "marks"} not saved yet.</strong> {problem} Keep this tab open; it will keep trying.</>}
      </p>
      {count > 0 && <Button variant="plain" size="small" onClick={() => void save()}>Try now</Button>}
    </div>
  );
}
