import type { ReactNode } from "react";
import SectionHeading from "@/components/ui/SectionHeading";

/** The club's rules, on one readable glass card. */
export default function PolicyPage({ title, accent, updated, children }: { title: string; accent: string; updated: string; children: ReactNode }) {
  return (
    <div className="page py-16 sm:py-20">
      <SectionHeading as="h1" label="Legal" title={title} accent={accent}>Last updated: {updated}</SectionHeading>
      <article className="glass-card glass-line prose-club mx-auto mt-12 px-5 pb-8 sm:px-10 sm:pb-12">{children}</article>
    </div>
  );
}
