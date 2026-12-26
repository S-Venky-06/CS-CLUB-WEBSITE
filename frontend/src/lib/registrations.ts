import { isComplete, type Registration } from "./events";

export interface AdminRegistration extends Registration {
  attendedMembers: string[];
  transactionId?: string;
  otherComments?: string;
}

/** One student, whether they registered the team or were added to it. */
export interface Person {
  key: string;
  registration: AdminRegistration;
  name: string;
  email: string;
  phone: string;
  rollNumber: string;
  branch: string;
  section: string;
  isLead: boolean;
  present: boolean;
}

export interface Filters {
  q: string;
  event: string;
  payment: string;
  attendance: string;
  branch: string;
  email: string;
}

export const FILTER_KEYS = ["q", "event", "payment", "attendance", "branch", "email"] as const;

const PAYMENT: Record<string, { label: string; tone: "ok" | "wait" | "bad" }> = {
  CONFIRMED: { label: "Paid", tone: "ok" },
  SUCCESS: { label: "Paid", tone: "ok" },
  FREE: { label: "Free", tone: "ok" },
  PENDING: { label: "Not paid", tone: "wait" },
  FAILED: { label: "Payment failed", tone: "bad" },
};

export const paymentState = (registration: Pick<Registration, "paymentStatus">) =>
  PAYMENT[registration.paymentStatus ?? ""] ?? { label: registration.paymentStatus || "Unknown", tone: "wait" as const };

export function emailState(registration: Registration): { label: string; tone: "ok" | "wait" | "bad" } {
  if (registration.emailStatus === "SENT") return { label: "Sent", tone: "ok" };
  if (registration.emailStatus === "FAILED") return { label: "Failed", tone: "bad" };
  return { label: "Not sent", tone: "wait" };
}

export const teamCount = (registration: Registration) => 1 + (registration.teamMembers?.length ?? 0);

export function peopleIn(registrations: AdminRegistration[]): Person[] {
  return registrations.flatMap((registration) =>
    [registration, ...(registration.teamMembers ?? [])].map((student, index) => ({
      key: `${registration.registrationId} ${student.rollNumber || index}`,
      registration,
      name: student.name,
      email: student.email,
      phone: student.phone,
      rollNumber: student.rollNumber,
      branch: student.branch,
      section: student.section,
      isLead: index === 0,
      present: registration.attendedMembers.includes(student.rollNumber),
    })),
  );
}

const plain = (value: string | undefined) => (value ?? "").trim().toLowerCase();

/** Every word typed has to appear somewhere in the person's or team's details. */
export function matchesSearch(person: Person, search: string): boolean {
  const { registration } = person;
  const text = [person.name, person.rollNumber, person.email, person.phone, registration.teamName, registration.registrationId, registration.transactionId]
    .map(plain)
    .join("\n");
  return plain(search).split(/\s+/).every((word) => text.includes(word));
}

export function filterPeople(people: Person[], filters: Filters): Person[] {
  return people.filter((person) => {
    const { registration } = person;
    if (filters.event && registration.eventId !== filters.event) return false;
    if (filters.payment === "unpaid" && registration.paymentStatus !== "PENDING") return false;
    if (filters.payment === "complete" && !isComplete(registration)) return false;
    if (filters.payment === "failed" && registration.paymentStatus !== "FAILED") return false;
    if (filters.attendance && person.present !== (filters.attendance === "present")) return false;
    if (filters.branch && plain(person.branch) !== plain(filters.branch)) return false;
    if (filters.email === "failed" && !(isComplete(registration) && registration.emailStatus === "FAILED")) return false;
    if (filters.email === "sent" && registration.emailStatus !== "SENT") return false;
    return !filters.q || matchesSearch(person, filters.q);
  });
}

/** Each branch once, however people capitalised it. */
export function branchesIn(people: Person[]): string[] {
  const names = new Map<string, string>();
  for (const { branch } of people) if (plain(branch) && !names.has(plain(branch))) names.set(plain(branch), branch.trim());
  return [...names.values()].sort((a, b) => a.localeCompare(b));
}
