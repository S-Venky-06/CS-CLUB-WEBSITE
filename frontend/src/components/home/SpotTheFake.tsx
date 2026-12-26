"use client";

import { useState } from "react";

/** Each pair has one address that belongs to the college and one that only looks like it. */
const rounds = [
  { real: "gcet.edu.in/results", fake: "gcet-edu.in/results", why: "The dot became a dash, so it's a completely different site." },
  { real: "exams.gcet.edu.in", fake: "gcet.edu.in.exam-portal.top", why: "Read from the right: this site belongs to exam-portal.top." },
  { real: "gcet.edu.in/login", fake: "gcet.edu.in@fees-pay.xyz", why: "Everything before the @ is ignored. You'd land on fees-pay.xyz." },
];

/** A taste of Shastra: three rounds of finding the fake web address. */
export default function SpotTheFake() {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const finished = round === rounds.length;

  if (finished) {
    return (
      <div className="fake-card">
        <p className="text-[clamp(4.5rem,12vw,9rem)] font-black leading-none">{score}/{rounds.length}</p>
        <p className="mt-4 text-xl font-semibold" role="status">
          {score === rounds.length ? "Nobody is phishing you." : score > 0 ? "Not bad. The fakes get harder at Shastra." : "They got you. Better here than in your inbox."}
        </p>
        <button type="button" className="press mt-7 min-h-14 cursor-pointer rounded-full bg-ink px-7 text-lg font-bold text-paper" onClick={() => { setRound(0); setScore(0); setPicked(null); }}>Play again</button>
      </div>
    );
  }

  const { real, fake, why } = rounds[round];
  const options = round % 2 === 0 ? [real, fake] : [fake, real];
  return (
    <div className="fake-card">
      <p className="flex items-baseline justify-between gap-4 text-xl font-bold sm:text-2xl">
        Tap the fake address
        <span className="text-base font-semibold opacity-75">{round + 1} of {rounds.length}</span>
      </p>
      <div className="mt-6 grid gap-3">
        {options.map((option) => {
          const state = !picked ? "" : option === fake ? "bg-orange border-orange" : picked === option ? "bg-magenta border-magenta text-paper" : "opacity-50";
          return (
            <button
              key={option}
              type="button"
              disabled={picked !== null}
              onClick={() => { setPicked(option); if (option === fake) setScore(score + 1); }}
              className={`press min-h-16 cursor-pointer break-all rounded-lg border-2 border-ink px-5 py-3 text-left text-lg font-semibold transition-colors disabled:cursor-default sm:text-xl ${state}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      <div className="mt-5 min-h-28" role="status">
        {!picked ? (
          <p className="text-lg">One of these takes you somewhere else entirely.</p>
        ) : (
          <>
            <p className="text-lg"><strong>{picked === fake ? "Yes, that's the fake." : "That one is real."}</strong> {why}</p>
            <button type="button" className="press mt-3 min-h-12 cursor-pointer rounded-full bg-ink px-6 font-bold text-paper" onClick={() => { setRound(round + 1); setPicked(null); }}>
              {round + 1 === rounds.length ? "See your score" : "Next one"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
