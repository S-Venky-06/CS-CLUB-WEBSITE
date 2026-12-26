import type { Metadata } from "next";
import Image from "next/image";
import MemberTabs from "@/components/members/MemberTabs";
import TeamDots from "@/components/home/TeamDots";
import { buttonClass } from "@/components/ui/Button";
import Icon, { type IconName } from "@/components/ui/icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { DDMM_URL, ddmm } from "@/content/club";
import { memberGroups, type Member } from "@/content/members";

export const metadata: Metadata = {
  title: "Members",
  description: "Meet the students who lead and run the Cybersecurity Club of GCET, and Team DDMM, its capture-the-flag team.",
};

const groupStyles: Record<string, { icon: IconName; columns: string }> = {
  leadership: { icon: "shield", columns: "sm:grid-cols-3 max-w-5xl mx-auto lg:gap-8" },
  leads: { icon: "award", columns: "grid-cols-2 md:grid-cols-3 lg:grid-cols-5" },
  core: { icon: "users", columns: "grid-cols-2 md:grid-cols-3 lg:grid-cols-6" },
  "new-members": { icon: "sparkles", columns: "grid-cols-2 md:grid-cols-4 lg:grid-cols-7" },
};

export default function MembersPage() {
  const tabs = [
    ...memberGroups.map((group) => ({
      id: group.id,
      label: group.title,
      icon: groupStyles[group.id].icon,
      panel: (
        <ul className={`grid gap-4 sm:gap-5 ${groupStyles[group.id].columns}`}>
          {group.members.map((member) => <Person key={member.name} member={member} large={group.id === "leadership"} />)}
        </ul>
      ),
    })),
    { id: "ddmm", label: "Team DDMM (CTF)", icon: "trophy" as const, panel: <TeamDdmm /> },
  ];

  return (
    <div className="page py-16 sm:py-20">
      <SectionHeading as="h1" label="Command structure" title="Meet the" accent="Core Team">
        The dedicated student leaders driving the training, operations, and technical innovation of the
        Cybersecurity Club.
      </SectionHeading>
      <MemberTabs tabs={tabs} />
    </div>
  );
}

function Person({ member, large }: { member: Member; large: boolean }) {
  const links = [
    { label: "LinkedIn", icon: "linkedin", href: member.linkedin },
    { label: "Instagram", icon: "instagram", href: member.instagram },
  ] as const;

  return (
    <li className="member-card glass-card glass-lift flex flex-col overflow-clip">
      <div className="grey-photo aspect-3/4 bg-raised">
        <Image
          src={member.image}
          alt=""
          fill
          fetchPriority="low"
          sizes={large ? "(min-width: 640px) 20rem, 92vw" : "(min-width: 1024px) 14rem, (min-width: 768px) 33vw, 50vw"}
          className="object-cover object-top"
          style={{ objectPosition: member.crop }}
        />
        {member.ddmm && (
          <span className="absolute left-2.5 top-2.5 z-2 inline-flex items-center gap-1 rounded-full bg-orange px-2.5 py-1 text-[0.6875rem] font-extrabold uppercase tracking-wide text-ink shadow-[0_0_0.9rem_rgb(244_120_32/0.7)]">
            <Icon name="trophy" className="size-3" />Team DDMM
          </span>
        )}
      </div>
      <div className={`flex flex-1 flex-col ${large ? "p-5" : "p-4"}`}>
        {member.role && (
          <p className="mb-3 self-start rounded bg-linear-to-r from-magenta to-pink px-2.5 py-1 text-[0.6875rem] font-bold uppercase leading-tight tracking-wider text-white">{member.role}</p>
        )}
        <h3 className={large ? "text-xl" : "text-base"}>{member.name}</h3>
        {member.note && <p className="mt-1 text-sm text-haze">{member.note}</p>}
        <p className="mt-auto flex gap-2 pt-4">
          {links.map((link) => link.href && (
            <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${member.name} on ${link.label}`} className="icon-tile size-10!">
              <Icon name={link.icon} />
            </a>
          ))}
        </p>
      </div>
    </li>
  );
}

function TeamDdmm() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="glass-prominent glass-line p-6 sm:p-10 lg:p-12">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div className="max-w-2xl">
            <h3 className="text-4xl sm:text-5xl">Team <span className="gradient-text">DDMM</span></h3>
            <p className="mt-4 text-xl font-semibold text-orange-bright">Breaking systems. Capturing flags.</p>
            <p className="mt-2 text-lg text-haze">
              The club&apos;s capture-the-flag team. They&apos;ve played 15 contests and finished on the podium in 5.
            </p>
          </div>
          <a href={DDMM_URL} target="_blank" rel="noopener noreferrer" className={buttonClass("main", "large")}>
            Visit Team DDMM <Icon name="external-link" />
          </a>
        </div>
        <TeamDots className="mt-10" />
        <p className="mt-5 text-lg"><strong>2nd of 212 teams</strong> <span className="text-haze">at HackZero &apos;26. They&apos;re the orange dot.</span></p>
      </div>

      <div className="grid gap-6 sm:gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section className="glass-card p-6 sm:p-9">
          <h4 className="font-heading flex items-center gap-2.5 text-xl font-bold"><Icon name="clock" className="size-5 text-orange" />Their history</h4>
          <ol className="mt-7 space-y-8 border-l border-pink/40 pl-7">
            {ddmm.history.map((entry) => (
              <li key={entry.what} className="relative">
                <span className="absolute -left-[2.1rem] top-1.5 size-3 rounded-full bg-orange shadow-[0_0_0.8rem_var(--color-orange)]" />
                <p className="text-sm font-bold text-orange-bright">{entry.when}</p>
                <h5 className="font-heading mt-1 text-xl font-bold">{entry.what}</h5>
                <p className="mt-1.5 text-haze">{entry.detail}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="glass-card self-start p-6 sm:p-9">
          <h4 className="font-heading flex items-center gap-2.5 text-xl font-bold"><Icon name="target" className="size-5 text-pink" />What they play</h4>
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {ddmm.skills.map((skill) => <li key={skill} className="rounded-lg border border-rule bg-ink/60 px-3.5 py-2 font-medium">{skill}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
