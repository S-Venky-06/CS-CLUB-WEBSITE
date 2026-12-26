"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import Button, { buttonClass } from "@/components/ui/Button";
import { readUnsaved, readUnsavedOnServer, save, startSaving, subscribeUnsaved } from "@/lib/attendance";
import { ToastProvider } from "./Toast";

const links = [
  { label: "Overview", href: "/dashboard" },
  { label: "Check-in", href: "/dashboard/check-in" },
  { label: "Registrations", href: "/dashboard/registrations" },
  { label: "Events", href: "/dashboard/events" },
  { label: "Announcements", href: "/dashboard/announcements" },
  { label: "Members", href: "/dashboard/members", superAdmin: true },
  { label: "Settings", href: "/dashboard/settings" },
  { label: "Activity", href: "/dashboard/activity" },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const { user, loading, logout, openSignIn } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  useEffect(() => (isAdmin ? startSaving() : undefined), [isAdmin]);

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
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <header className="sticky top-0 z-30 border-b border-rule bg-ink lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="flex min-h-full flex-col">
            <div className="flex min-h-16 items-center justify-between gap-3 px-4 lg:pt-5">
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center gap-2.5">
                <Image src="/club-mark.webp" alt="" width={35} height={40} className="h-9 w-auto" priority />
                <span className="font-bold leading-tight">Club admin</span>
              </Link>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="admin-menu"
                onClick={() => setMenuOpen(!menuOpen)}
                className="min-h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-violet/40 lg:hidden"
              >
                {menuOpen ? "Close" : "Menu"}
              </button>
            </div>
            <div id="admin-menu" className={`${menuOpen ? "flex" : "hidden"} max-h-[calc(100dvh-4rem)] flex-1 flex-col overflow-y-auto px-2 pb-4 lg:flex lg:max-h-none`}>
              <nav aria-label="Admin">
                <ul className="lg:mt-3">
                  {shown.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={isCurrent(link.href) ? "page" : undefined}
                        className={`flex min-h-11 items-center rounded-lg px-3 font-medium ${isCurrent(link.href) ? "bg-violet text-paper" : "text-haze hover:bg-raised hover:text-paper"}`}
                      >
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
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main id="main-content" className="page flex flex-1 flex-col justify-center py-16">
      <div className="max-w-lg">
        <h1 className="mb-3 text-3xl">{title}</h1>
        {children}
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
    <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-bad bg-raised px-4 py-2">
      <p>
        {notice ?? <><strong>{count} attendance {count === 1 ? "mark" : "marks"} not saved yet.</strong> {problem} Keep this tab open; it will keep trying.</>}
      </p>
      {count > 0 && <Button variant="plain" size="small" onClick={() => void save()}>Try now</Button>}
    </div>
  );
}
