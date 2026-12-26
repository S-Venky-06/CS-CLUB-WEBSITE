import type { Metadata } from "next";
import Challenge from "@/components/challenge/Challenge";
import SectionHeading from "@/components/ui/SectionHeading";

export const metadata: Metadata = {
  title: "Challenge",
  description: "Three small security puzzles from the Cybersecurity Club of GCET. No experience needed, and there are hints.",
};

// The first puzzle. React leaves comments out of the page, so this one goes in as plain HTML.
const hidden = { __html: "<!-- You looked behind the page. Good habit. The first answer is gcet{always_read_the_source} -->" };

export default function ChallengePage() {
  return (
    <div className="page py-16 sm:py-20">
      <div hidden dangerouslySetInnerHTML={hidden} />
      <SectionHeading as="h1" label="Hidden challenge" title="Break the Lock" accent="for Real">
        Three small puzzles, one for each ring. No experience needed, and every puzzle has a hint. Answers
        look like <strong className="text-paper">gcet&#123;something&#125;</strong>.
      </SectionHeading>
      <Challenge />
      <p className="mx-auto mt-12 max-w-2xl text-center text-haze">
        Enjoy this? Keep it friendly: only test things you own or have permission to test.
      </p>
    </div>
  );
}
