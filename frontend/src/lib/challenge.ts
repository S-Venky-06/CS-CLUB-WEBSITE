/** Answers to the puzzles on /challenge, as SHA-256 hashes, so this file doesn't give them away. */
const ANSWERS = [
  "9c9f01f72c76414eae62db76a31be037f54ca8fbfb51937fc0deeaed5e346d6b",
  "1c91332785dc4e5cf7b7de5594184c3ee76ecc6a2fbc26d9a163f7c4cbb02776",
  "3fd19e6e38d9349f195f08f9ebc7d51af896f9730dfed3c138d7d1a7c88c6c8d",
];
export const PUZZLES = ANSWERS.length;

async function hash(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Accepts the answer with or without its gcet{ } wrapper. */
export async function isRight(puzzle: number, answer: string) {
  const text = answer.trim().toLowerCase();
  if (!text) return false;
  return (await hash(text)) === ANSWERS[puzzle] || (await hash(`gcet{${text}}`)) === ANSWERS[puzzle];
}

// Which puzzles this visitor has solved, as digits: "02" means the first and the third. Kept on their device only.
const KEY = "challenge-solved";
const listeners = new Set<() => void>();
let memory = "";

export function readSolved() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return memory;
  }
}
export const readSolvedOnServer = () => "";

function write(value: string) {
  memory = value;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Storage can be blocked. The page still works until it's closed.
  }
  listeners.forEach((notify) => notify());
}

export function markSolved(puzzle: number) {
  const solved = readSolved();
  if (!solved.includes(String(puzzle))) write(solved + puzzle);
}
export const startOver = () => write("");

export function subscribeSolved(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}
