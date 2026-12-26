import type { Registration, Teammate } from "@/lib/events";

export interface Draft {
  teamSize: number;
  teamName: string;
  name: string;
  phone: string;
  year: string;
  branch: string;
  section: string;
  rollNumber: string;
  /** Kept at full length, so choosing a smaller team and changing back loses nothing. */
  teammates: Teammate[];
}

const PREFIX = "csclub.draft.";
const ORDER_PREFIX = "csclub.order.";

export const emptyTeammate = (): Teammate => ({ name: "", email: "", phone: "", rollNumber: "", branch: "", section: "" });

const padTeammates = (list: Teammate[]) => [...list, emptyTeammate(), emptyTeammate(), emptyTeammate()].slice(0, 3);

/** Answers typed earlier in this tab, by this person, for this event. */
export function loadDraft(eventId: string, email: string): Draft | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PREFIX + eventId) ?? "null");
    return saved?.owner === email ? { ...saved.draft, teammates: padTeammates(saved.draft.teammates) } : null;
  } catch {
    return null;
  }
}

export function saveDraft(eventId: string, email: string, draft: Draft) {
  try {
    sessionStorage.setItem(PREFIX + eventId, JSON.stringify({ owner: email, draft }));
  } catch {
    // Storage is off or full: the answers still live in the open form.
  }
}

/** Remembers the last payment attempt, so it can be checked again after a reload. */
export function saveOrder(eventId: string, orderId: string) {
  try {
    sessionStorage.setItem(ORDER_PREFIX + eventId, orderId);
  } catch {
    // Only affects the "check again" shortcut.
  }
}

export function loadOrder(eventId: string): string | null {
  try {
    return sessionStorage.getItem(ORDER_PREFIX + eventId);
  } catch {
    return null;
  }
}

export function forgetDrafts() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(PREFIX) || key.startsWith(ORDER_PREFIX)) sessionStorage.removeItem(key);
    }
  } catch {
    // Nothing was stored.
  }
}

/**
 * Where a new form starts: an unpaid attempt at this event in full, otherwise the person's
 * own details from their last registration, otherwise just their name.
 */
export function startDraft(name: string, teamSize: number, unpaid: Registration | null, previous: Registration | null): Draft {
  const source = unpaid ?? previous;
  return {
    teamSize: unpaid?.teamSize ?? teamSize,
    teamName: unpaid?.teamName ?? "",
    name: source?.name || name,
    phone: source?.phone ?? "",
    // Older registrations all say "2nd Year", because the form never asked.
    year: unpaid?.year ?? "",
    branch: source?.branch ?? "",
    section: source?.section ?? "",
    rollNumber: source?.rollNumber ?? "",
    teammates: padTeammates(unpaid?.teamMembers ?? []),
  };
}

const PHONE = /^[0-9]{10}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Errors = Record<string, string>;

const roll = (value: string) => value.trim().toUpperCase();

/** Checks one part of the form. Keys match the field IDs. */
export function checkTeam(draft: Draft): Errors {
  return draft.teamSize > 1 && !draft.teamName.trim() ? { teamName: "Give your team a name." } : {};
}

function checkPerson(person: Pick<Teammate, "name" | "phone" | "rollNumber" | "branch" | "section">, prefix: string): Errors {
  const errors: Errors = {};
  if (!person.name.trim()) errors[`${prefix}name`] = "Enter a name.";
  if (!PHONE.test(person.phone)) errors[`${prefix}phone`] = "Enter a 10-digit mobile number.";
  if (!person.rollNumber.trim()) errors[`${prefix}rollNumber`] = "Enter a roll number.";
  if (!person.branch) errors[`${prefix}branch`] = "Choose a branch.";
  if (!person.section.trim()) errors[`${prefix}section`] = "Enter a section.";
  return errors;
}

export function checkYou(draft: Draft): Errors {
  return { ...checkPerson(draft, ""), ...(!draft.year && { year: "Choose your year." }) };
}

export function checkTeammate(draft: Draft, index: number): Errors {
  const mate = draft.teammates[index];
  const prefix = `mate${index}-`;
  const errors = checkPerson(mate, prefix);
  if (!EMAIL.test(mate.email.trim())) errors[`${prefix}email`] = "Enter a valid email address.";
  const others = [draft.rollNumber, ...draft.teammates.slice(0, draft.teamSize - 1).filter((_, i) => i !== index).map((m) => m.rollNumber)];
  if (mate.rollNumber.trim() && others.some((other) => roll(other) === roll(mate.rollNumber))) {
    errors[`${prefix}rollNumber`] = "This roll number is already on the team.";
  }
  return errors;
}

/** The request body for the API. */
export function toRequest(eventId: string, draft: Draft) {
  const { teammates, teamName, ...rest } = draft;
  return {
    ...rest,
    eventId,
    name: draft.name.trim(),
    section: draft.section.trim(),
    rollNumber: roll(draft.rollNumber),
    teamName: draft.teamSize > 1 ? teamName.trim() : "",
    teamMembers: teammates.slice(0, draft.teamSize - 1).map((mate) => ({
      name: mate.name.trim(),
      email: mate.email.trim(),
      phone: mate.phone,
      rollNumber: roll(mate.rollNumber),
      branch: mate.branch,
      section: mate.section.trim(),
    })),
  };
}
