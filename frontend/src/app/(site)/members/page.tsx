import type { Metadata } from "next";
import Image from "next/image";
import { buttonClass } from "@/components/ui/Button";
import { DDMM_URL, ddmm } from "@/content/club";
import { memberCount, memberGroups, type Member } from "@/content/members";

export const metadata: Metadata = {
  title: "Members",
  description: "Meet the students who lead and run the Cybersecurity Club of GCET, and Team DDMM, its capture-the-flag team.",
};

// Each group gets one row on a laptop.
const columns: Record<string, string> = {
  leadership: "md:grid-cols-3",
  leads: "sm:grid-cols-3 lg:grid-cols-5",
  core: "sm:grid-cols-3 lg:grid-cols-6",
  "new-members": "sm:grid-cols-3 lg:grid-cols-7",
};

export default function MembersPage() {
  return (
    <>
      <div className="page py-12 sm:py-16">
        <h1 className="text-4xl font-extrabold font-stretch-125% sm:text-5xl">The people behind the club</h1>
        <p className="mt-5 max-w-[38rem] text-lg text-haze">
          {memberCount} students plan the events, teach the sessions and compete for the college.
        </p>

        {memberGroups.map((group, index) => (
          <section key={group.id} id={group.id} className="mt-14">
            <h2 className="text-2xl">{group.title}</h2>
            <ul className={`mt-5 grid grid-cols-2 gap-x-5 gap-y-9 ${columns[group.id]}`}>
              {group.members.map((member) => (
                <Person key={member.name} member={member} large={index === 0} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section id="ddmm" className="bg-violet">
        <div className="page grid gap-x-16 gap-y-10 py-16 sm:py-20 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="text-3xl sm:text-4xl">Team DDMM</h2>
            <p className="mt-4 max-w-[32rem]">
              The club&apos;s capture-the-flag team. They&apos;ve played 15 contests and finished on the podium in 5.
            </p>
            <h3 className="mt-8 text-lg">What they play</h3>
            <ul className="mt-2 list-disc pl-5">
              {ddmm.skills.map((skill) => <li key={skill}>{skill}</li>)}
            </ul>
            <a href={DDMM_URL} target="_blank" rel="noopener noreferrer" className={buttonClass("quiet", "normal", "mt-8")}>
              Visit the Team DDMM site
            </a>
          </div>
          <ol className="divide-y divide-line/50 border-y border-line/50">
            {ddmm.history.map((entry) => (
              <li key={entry.what} className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[7rem_1fr]">
                <span>{entry.when}</span>
                <div>
                  <h3 className="text-xl">{entry.what}</h3>
                  <p className="mt-1.5">{entry.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

function Person({ member, large }: { member: Member; large: boolean }) {
  const links = [
    { label: "LinkedIn", href: member.linkedin },
    { label: "Instagram", href: member.instagram },
  ].filter((link) => link.href);

  return (
    <li>
      <Image
        src={member.image}
        alt=""
        width={large ? 400 : 240}
        height={large ? 500 : 300}
        sizes={large ? "(min-width: 768px) 24rem, 50vw" : "(min-width: 1024px) 14rem, (min-width: 640px) 33vw, 50vw"}
        className="aspect-4/5 w-full rounded bg-raised object-cover object-top"
      />
      <h3 className={`mt-3 ${large ? "text-xl" : "text-lg"}`}>{member.name}</h3>
      {member.role && <p>{member.role}</p>}
      {member.ddmm && <p className="text-haze">Plays CTFs in Team DDMM</p>}
      {member.note && <p className="text-haze">{member.note}</p>}
      {links.length > 0 && (
        <p className="mt-1 flex flex-wrap gap-x-4">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${member.name} on ${link.label}`}
              className="inline-flex min-h-9 items-center text-sm text-haze underline underline-offset-4 hover:text-paper"
            >
              {link.label}
            </a>
          ))}
        </p>
      )}
    </li>
  );
}
