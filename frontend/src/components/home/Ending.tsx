import Image from "next/image";
import ScrollProgress from "./ScrollProgress";

export default function Ending() {
  return (
    <ScrollProgress id="about" className="relative overflow-clip bg-night">
      <div className="wide grid items-center gap-x-16 gap-y-10 py-20 sm:py-32 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-12">
          <div>
            <h2 className="text-3xl sm:text-4xl">Our mission</h2>
            <p className="mt-4 max-w-[38rem] text-xl leading-relaxed sm:text-2xl">
              To cultivate a culture of cybersecurity awareness and expertise within our institution, empowering
              students with practical skills in ethical hacking, digital forensics and secure software development.
            </p>
          </div>
          <div>
            <h2 className="text-3xl sm:text-4xl">Our vision</h2>
            <p className="mt-4 max-w-[38rem] text-xl leading-relaxed sm:text-2xl">
              To become a nationally recognised student cybersecurity organisation that produces industry-ready
              professionals and contributes to a safer digital ecosystem through innovation and collaboration.
            </p>
          </div>
        </div>
        <figure className="end-lock">
          <Image src="/lock/closed.webp" alt="" width={900} height={900} sizes="(min-width: 1024px) 34rem, 90vw" className="moves h-auto w-full" />
          <figcaption className="mx-auto max-w-[24rem] text-center text-lg text-haze">
            Locked again. There&apos;s more hidden on this site than one lock, and it starts where only the curious look: behind the page.
          </figcaption>
        </figure>
      </div>
    </ScrollProgress>
  );
}
