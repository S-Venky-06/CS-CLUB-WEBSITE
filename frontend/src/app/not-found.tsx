import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

// Next.js attaches this page to every route, so it stays free of data and the site header.
export default function NotFound() {
  return (
    <main id="main-content" className="page grid min-h-dvh place-items-center py-16">
      <div className="backdrop" aria-hidden="true" />
      <div className="isolate w-full max-w-xl">
        <div className="glass-prominent glass-halo p-8 text-center sm:p-14">
          <p className="glitch font-heading text-[clamp(6rem,30vw,10rem)] font-bold leading-none tracking-tight" data-text="404" aria-hidden="true">404</p>
          <h1 className="mt-6 text-3xl sm:text-4xl">This page doesn&apos;t <span className="gradient-text">exist</span></h1>
          <p className="mt-4 text-lg text-haze">The link may be old, or the address may have a typo.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className={buttonClass("main")}>Go to the home page</Link>
            <Link href="/events" className={buttonClass("quiet")}>See our events</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
