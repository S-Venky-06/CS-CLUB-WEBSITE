import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import Icon from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import Tilt from "./Tilt";

const cards = [
  {
    icon: "target",
    title: "Our Mission",
    text: "To cultivate a culture of cybersecurity awareness and expertise within our institution, empowering students with practical skills in ethical hacking, digital forensics, and secure software development.",
  },
  {
    icon: "eye",
    title: "Our Vision",
    text: "To become a nationally recognized student cybersecurity organization that produces industry-ready professionals and contributes to a safer digital ecosystem through innovation and collaboration.",
  },
  {
    icon: "users",
    title: "Who We Are",
    text: "A passionate community of aspiring cybersecurity professionals, united by our curiosity for technology and commitment to defending the digital world. From beginners to advanced practitioners, everyone has a place here.",
  },
] as const;

export default function Purpose() {
  return (
    <>
      <section id="about" className="page py-20 sm:py-28">
        <SectionHeading label="About the club" title="Driven by" accent="Purpose">
          We bridge the gap between academic learning and real-world cybersecurity challenges through a community
          built on knowledge sharing, innovation, and ethical practice.
        </SectionHeading>
        <div className="mt-14 grid gap-6 md:grid-cols-3 lg:gap-8">
          {cards.map((card) => (
            <Tilt key={card.title} flat>
              <div className="glass-card glass-line h-full p-7 lg:p-9">
                <span className="grid size-14 place-items-center rounded-full border border-paper/15 bg-paper/5"><Icon name={card.icon} className="size-7" /></span>
                <h3 className="mt-6 text-2xl">{card.title}</h3>
                <p className="mt-4 text-haze">{card.text}</p>
              </div>
            </Tilt>
          ))}
        </div>
      </section>
      <section className="page pb-24 sm:pb-32">
        <div className="glass-card grid items-center gap-x-10 overflow-clip p-6 sm:p-10 md:grid-cols-[1fr_18rem]">
          <div>
            <p className="chip"><Icon name="flag" />Hidden challenge</p>
            <h2 className="mt-5 text-3xl sm:text-5xl">The lock closed again. <span className="gradient-text">Can you break it for real?</span></h2>
            <p className="mt-5 max-w-xl text-lg text-haze">Three small puzzles are hidden on this site. No experience needed, and there are hints.</p>
            <Link href="/challenge" className={buttonClass("main", "large", "mt-7")}>Take the challenge <Icon name="arrow-right" className="size-5" /></Link>
          </div>
          <Image src="/lock/closed.webp" alt="" width={900} height={900} sizes="22rem" className="mx-auto h-auto w-72 max-w-full md:-my-10 md:w-full" />
        </div>
      </section>
    </>
  );
}
