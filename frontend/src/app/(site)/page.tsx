import Image from "next/image";
import Link from "next/link";
import SignalArcs from "@/components/site/SignalArcs";
import { buttonClass } from "@/components/ui/Button";
import { moments, programmes } from "@/content/club";
import { memberCount } from "@/content/members";
import { closedReason, formatDayTime, formatPrice } from "@/lib/events";
import { getOpenEvent } from "@/lib/site-data";

export default async function HomePage() {
  const event = await getOpenEvent();
  const open = event && !closedReason(event, null) ? event : null;

  return (
    <>
      <section className="page grid items-center gap-x-10 gap-y-12 overflow-hidden py-12 sm:py-16 lg:min-h-[calc(100dvh-8rem)] lg:max-h-[52rem] lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="text-[clamp(2.5rem,1.4rem+4.6vw,4.75rem)] font-extrabold leading-[1.02] tracking-[-0.02em] font-stretch-125%">
            <span className="block">Learn to break it.</span> <span className="block">Then learn to defend it.</span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg text-haze">
            We&apos;re the student cybersecurity club at Geethanjali College. We run workshops, capture-the-flag
            contests and Cyber Congress. You don&apos;t need any experience to join in, just curiosity.
          </p>

          {open ? (
            <div className="mt-9 max-w-[34rem] border-l-4 border-orange pl-5">
              <h2 className="text-xl">{open.title}</h2>
              <p className="mt-1 text-haze">
                {formatDayTime(open.date)}
                {open.location && <>, {open.location}</>}. {formatPrice(open)}.
              </p>
              <Link href="/events" className={buttonClass("main", "large", "mt-5 w-full sm:w-auto")}>See details and register</Link>
            </div>
          ) : (
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/events" className={buttonClass("main", "large")}>See our events</Link>
              <Link href="/members" className={buttonClass("quiet", "large")}>Meet the members</Link>
            </div>
          )}
        </div>

        <figure className="mx-auto w-full max-w-72 sm:max-w-md lg:max-w-none">
          <SignalArcs taken={open ? 1 - open.placesLeft / open.capacity : undefined} className="h-auto w-full" />
          {open && (
            <figcaption className="mt-4 text-center text-lg">
              <strong>{open.placesLeft}</strong> of {open.capacity} places left
            </figcaption>
          )}
        </figure>
      </section>

      <section aria-label="Photos from club events" className="grid grid-cols-2 gap-1 md:grid-cols-4 md:grid-rows-2">
        {moments.map((photo, index) => (
          <div key={photo.src} className={`relative aspect-3/2 bg-raised ${index === 0 ? "col-span-2 row-span-2" : ""} ${index === 5 ? "hidden" : ""}`}>
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes={index === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
              className="object-cover"
            />
          </div>
        ))}
      </section>

      <section className="page py-16 sm:py-24">
        <h2 className="text-3xl sm:text-4xl">What we run</h2>
        <ul className="mt-8 divide-y divide-rule border-y border-rule">
          {programmes.map((item) => (
            <li key={item.name} className="grid gap-x-10 gap-y-2 py-7 md:grid-cols-[1fr_1.6fr]">
              <h3 className="text-2xl font-stretch-125%">{item.name}</h3>
              <div className="max-w-[38rem]">
                <p className="font-semibold">{item.summary}</p>
                <p className="mt-1 text-haze">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="about" className="bg-violet">
        <div className="page grid gap-x-16 gap-y-10 py-16 sm:py-24 md:grid-cols-2">
          <div>
            <h2 className="text-3xl">Our mission</h2>
            <p className="mt-4 max-w-[34rem]">
              To cultivate a culture of cybersecurity awareness and expertise within our institution, empowering
              students with practical skills in ethical hacking, digital forensics and secure software development.
            </p>
          </div>
          <div>
            <h2 className="text-3xl">Our vision</h2>
            <p className="mt-4 max-w-[34rem]">
              To become a nationally recognised student cybersecurity organisation that produces industry-ready
              professionals and contributes to a safer digital ecosystem through innovation and collaboration.
            </p>
          </div>
        </div>
      </section>

      <section className="grid items-center lg:grid-cols-2">
        <div className="relative aspect-3/2">
          <Image src={moments[5].src} alt={moments[5].alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="page py-12">
          <h2 className="text-3xl sm:text-4xl">{memberCount} students run the club</h2>
          <p className="mt-4 max-w-[30rem] text-haze">
            Some compete in CTFs, some teach, and some keep the events running. Come and find out where you fit.
          </p>
          <Link href="/members" className={buttonClass("quiet", "normal", "mt-6")}>Meet the members</Link>
        </div>
      </section>
    </>
  );
}
