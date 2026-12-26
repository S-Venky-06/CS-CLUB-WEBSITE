import Image from "next/image";
import Link from "next/link";
import { memberCount, memberGroups } from "@/content/members";
import ScrollProgress from "./ScrollProgress";

const people = memberGroups.flatMap((group) => group.members);

export default function People() {
  return (
    <ScrollProgress className="relative overflow-clip bg-night">
      <div className="wide pb-10 pt-8 sm:pb-14">
        <h2 className="stretch-in moves text-[clamp(2.9rem,9vw,8.5rem)] font-black leading-[0.88] tracking-[-0.03em]">{memberCount} students run this.</h2>
        <p className="mt-6 max-w-[34rem] text-xl">Some compete in CTFs, some teach, and some keep the events running. Come and find out where you fit.</p>
        <Link href="/members" className="press mt-7 inline-flex min-h-14 items-center rounded-full border-2 border-paper px-7 text-lg font-bold hover:bg-paper hover:text-ink">Meet the members</Link>
      </div>
      <ul className="faces">
        {people.map((person, i) => (
          <li key={person.name} style={{ animationDelay: `${((i * 8) % 21) * 0.9}s` }}>
            <Image src={person.image} alt="" fill sizes="(min-width: 1024px) 15vw, 34vw" className="object-cover object-top" style={{ objectPosition: person.crop }} />
            <span>{person.name}</span>
          </li>
        ))}
      </ul>
    </ScrollProgress>
  );
}
