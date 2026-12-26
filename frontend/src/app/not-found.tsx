import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

// Next.js attaches this page to every route, so it stays free of data and the site header.
export default function NotFound() {
  return (
    <main id="main-content" className="page py-16 sm:py-24">
      <Image src="/club-mark.webp" alt="" width={70} height={80} className="h-20 w-auto" />
      <h1 className="mt-10 text-4xl font-extrabold font-stretch-125% sm:text-5xl">This page doesn&apos;t exist</h1>
      <p className="mt-5 max-w-[34rem] text-lg text-haze">The link may be old, or the address may have a typo.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className={buttonClass("main")}>Go to the home page</Link>
        <Link href="/events" className={buttonClass("quiet")}>See our events</Link>
      </div>
    </main>
  );
}
