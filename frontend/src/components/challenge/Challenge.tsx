"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import Button, { buttonClass } from "@/components/ui/Button";
import Icon from "@/components/ui/icons";
import { TextField } from "@/components/ui/Field";
import { isRight, markSolved, PUZZLES, readSolved, readSolvedOnServer, startOver, subscribeSolved } from "@/lib/challenge";
import CipherRings from "./CipherRings";
import DoorReply from "./DoorReply";
import Finish from "./Finish";

const code = "rounded bg-ink px-1.5 py-0.5 font-mono text-[0.9em] text-orange-bright";

export default function Challenge() {
  const solved = useSyncExternalStore(subscribeSolved, readSolved, readSolvedOnServer);
  const count = solved.length;
  const done = count === PUZZLES;

  return (
    <div className="mt-12 grid items-start gap-6 lg:grid-cols-[20rem_1fr] lg:gap-10">
      <aside className="glass-prominent glass-line p-6 text-center lg:sticky lg:top-28">
        <div className="relative mx-auto aspect-square w-44 lg:w-60" aria-hidden="true">
          {done && <Image src="/lock/open-down.webp" alt="" fill sizes="15rem" className="unlock-open" />}
          <Image src="/lock/closed.webp" alt="" fill loading="eager" sizes="15rem" className={done ? "unlock-closed" : ""} />
        </div>
        <p role="status" className="font-heading mt-3 text-xl font-bold">{done ? "The lock is open" : `${count} of ${PUZZLES} rings turned`}</p>
        <div className="mt-4 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: PUZZLES }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${solved.includes(String(i)) ? "bg-linear-to-r from-pink to-orange" : "bg-rule"}`} />)}
        </div>
        {count > 0 && <Button variant="plain" size="small" className="mt-3" onClick={startOver}>Start over</Button>}
      </aside>

      <div className="min-w-0 space-y-6">
        {done && <Finish />}
        <Puzzle
          index={0}
          solved={solved.includes("0")}
          title="Behind the page"
          hint={<>On a laptop, press <b>Ctrl</b> and <b>U</b> here to see the page&apos;s source, then search it for {" "}<span className={code}>gcet</span>. On a phone, put <span className={code}>view-source:</span> in front of this page&apos;s address.</>}
          learnt="Anything a website sends you can be read. That's why developers never keep passwords in a page."
        >
          <p>What you see is only what the browser chose to draw. The page it was given has a note in it that never made it to your screen.</p>
        </Puzzle>
        <Puzzle
          index={1}
          solved={solved.includes("1")}
          title="Two rings of letters"
          hint={<>Julius Caesar hid messages by moving every letter along by the same number of places. Turn the inner ring one step at a time until the line below it starts with <span className={code}>gcet</span>.</>}
          learnt="There are only 25 ways to shift the alphabet, so trying them all is quick. Real ciphers have more keys than anyone could ever try."
        >
          <p>This message was locked by turning one ring of the alphabet inside another. Drag the inner ring to turn it back.</p>
          <CipherRings />
        </Puzzle>
        <Puzzle
          index={2}
          solved={solved.includes("2")}
          title="Nobody's home"
          hint={<>
            <p>A server&apos;s reply has two parts: the page, and a list of headers about it. Browsers don&apos;t show the headers. On a laptop, open the door, press <b>F12</b>, choose <b>Network</b>, reload, and click the request. On a phone, let us look for you.</p>
            <DoorReply />
          </>}
          learnt="Headers say how a server is set up. Checking them is one of the first things a security tester does."
        >
          <p>Behind this door is a very boring page. The answer isn&apos;t on it, but it does arrive with it.</p>
          <a href="/challenge/door" target="_blank" className={buttonClass("quiet", "normal", "mt-4")}>Open the door <Icon name="external-link" /></a>
        </Puzzle>
        {!done && <p className="text-haze">Stuck on all three? Come to a workshop, or ask us on the <Link href="/pages/contact" className="text-paper underline underline-offset-4">contact page</Link>.</p>}
      </div>
    </div>
  );
}

interface PuzzleProps {
  index: number;
  solved: boolean;
  title: string;
  hint: ReactNode;
  /** Shown once it's solved. */
  learnt: string;
  children: ReactNode;
}

function Puzzle({ index, solved, title, hint, learnt, children }: PuzzleProps) {
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  async function check(event: React.FormEvent) {
    event.preventDefault();
    if (!answer.trim()) return setError("Type your answer first.");
    if (!(await isRight(index, answer))) return setError("Not that one. Answers look like gcet{something}.");
    setError("");
    markSolved(index);
  }

  return (
    <section aria-labelledby={`puzzle-${index}`} className={`glass-card p-6 sm:p-9 ${solved ? "border-ok/50!" : "glass-line"}`}>
      <h2 id={`puzzle-${index}`} className="flex items-center gap-3 text-2xl sm:text-3xl">
        <span className={`grid size-10 shrink-0 place-items-center rounded-full border text-base ${solved ? "border-ok/60 bg-ok/15 text-ok" : "border-orange/45 bg-orange/15 text-orange-bright"}`}>{solved ? <Icon name="check" className="size-5" /> : index + 1}</span>
        {title}
      </h2>
      <div className="mt-4 text-lg text-haze">{children}</div>
      <div role="status">
        {solved && <p className="mt-6 rounded-xl border border-ok/40 bg-ok/10 px-4 py-3"><strong className="text-ok">Solved.</strong> {learnt}</p>}
      </div>
      {!solved && (
        <>
          <form noValidate onSubmit={(event) => void check(event)} className="mt-6 grid items-start gap-3 sm:grid-cols-[1fr_auto]">
            <TextField id={`answer-${index}`} label="Your answer" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="gcet{...}" value={answer} error={error} onChange={(event) => { setAnswer(event.target.value); setError(""); }} />
            <Button type="submit" className="min-h-12! sm:mt-7.5">Check answer</Button>
          </form>
          <details className="group mt-5">
            <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 font-semibold text-orange-bright [&::-webkit-details-marker]:hidden"><Icon name="lightbulb" className="size-5" /><span className="group-open:hidden">Show a hint</span><span className="hidden group-open:inline">Hide the hint</span></summary>
            <div className="mt-2 rounded-xl border border-rule bg-ink/60 p-4 text-haze">{hint}</div>
          </details>
        </>
      )}
    </section>
  );
}
