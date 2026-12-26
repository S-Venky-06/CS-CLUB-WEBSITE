import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import Icon from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { memberCount, memberGroups } from "@/content/members";

const people = memberGroups.flatMap((group) => group.members);

export default function People() {
  return (
    <section className="page py-20 sm:py-28">
      <SectionHeading label="Command structure" title={`${memberCount} Students Run`} accent="This">
        Some compete in CTFs, some teach, and some keep the events running. Come and find out where you fit.
      </SectionHeading>
      <ul className="faces mt-12">
        {people.map((person, i) => (
          <li key={person.name} style={{ animationDelay: `${((i * 8) % 21) * 0.9}s` }}>
            <Image src={person.image} alt="" fill sizes="(min-width: 1024px) 12vw, 32vw" className="object-cover object-top" style={{ objectPosition: person.crop }} />
            {/* Lets a long name with initials break after a dot. */}
            <span>{person.name.replaceAll(".", ".\u200b")}</span>
          </li>
        ))}
      </ul>
      <div className="mt-10 text-center">
        <Link href="/members" className={buttonClass("quiet", "large")}>Meet the core team <Icon name="arrow-right" /></Link>
      </div>
    </section>
  );
}
