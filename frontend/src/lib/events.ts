export interface ClubEvent {
  eventId: string;
  title: string;
  description: string;
  date: string;
  deadline: string;
  capacity: number;
  status: "active" | "cancelled" | "completed";
  location?: string;
  price: number;
  teamMin: number;
  teamMax: number;
}

/** The event people can register for now, with its live registration details. */
export interface OpenEvent extends ClubEvent {
  registrationOpen: boolean;
  /** A team takes one place, whatever its size. */
  placesLeft: number;
}

export interface Announcement {
  announcementId: string;
  title?: string;
  message: string;
  type?: "info" | "warning" | "urgent";
  createdAt: string;
}

export interface Teammate {
  name: string;
  email: string;
  phone: string;
  rollNumber: string;
  branch: string;
  section: string;
}

export interface Registration {
  registrationId: string;
  eventId: string;
  email: string;
  name: string;
  registeredAt: string;
  phone: string;
  year: string;
  section: string;
  branch: string;
  rollNumber: string;
  paymentStatus?: string;
  teamSize: number;
  teamName?: string;
  teamMembers?: Teammate[];
  emailStatus?: string;
}

// Always college time, so the server and every visitor's browser print the same thing.
const zone = { timeZone: "Asia/Kolkata" } as const;
const dayFormat = new Intl.DateTimeFormat("en-IN", { ...zone, day: "numeric", month: "long", year: "numeric" });
const shortDayFormat = new Intl.DateTimeFormat("en-IN", { ...zone, day: "numeric", month: "short" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { ...zone, hour: "numeric", minute: "2-digit", hour12: true });

const usable = (value: string) => !Number.isNaN(Date.parse(value));

export const formatDay = (value: string) => (usable(value) ? dayFormat.format(new Date(value)) : "Date to be announced");

export const formatDayTime = (value: string) =>
  usable(value) ? `${dayFormat.format(new Date(value))}, ${timeFormat.format(new Date(value))}` : "Date to be announced";

export const formatShortDayTime = (value: string) =>
  usable(value) ? `${shortDayFormat.format(new Date(value))}, ${timeFormat.format(new Date(value))}` : "";

export const formatPrice = (event: Pick<ClubEvent, "price">) =>
  event.price > 0 ? `₹${event.price} per person` : "Free";

export const isComplete = (registration: Pick<Registration, "paymentStatus">) =>
  ["CONFIRMED", "SUCCESS", "FREE"].includes(registration.paymentStatus ?? "");

/** Organisers write "Note: ..." at the end of a description; it is shown separately. */
export function splitNote(description: string): { text: string; note: string } {
  const match = /\bnote\s*:\s*/i.exec(description);
  if (!match) return { text: description.trim(), note: "" };
  return {
    text: description.slice(0, match.index).trim(),
    note: description.slice(match.index + match[0].length).trim(),
  };
}

export function teamLabel({ teamMin, teamMax }: Pick<ClubEvent, "teamMin" | "teamMax">): string {
  if (teamMax === 1) return "One person each";
  if (teamMin === 1) return `1 to ${teamMax} people`;
  if (teamMin === teamMax) return `Teams of ${teamMin}`;
  return `Teams of ${teamMin} to ${teamMax}`;
}

/** Why registration isn't possible, or null when it is. `now` is null until the page is running. */
export function closedReason(event: OpenEvent, now: number | null): string | null {
  if (!event.registrationOpen) return "Registration is closed for now.";
  if (now !== null && now >= Date.parse(event.deadline)) {
    return `Registration closed on ${formatShortDayTime(event.deadline)}.`;
  }
  if (event.placesLeft <= 0) return `All ${event.capacity} places are taken.`;
  return null;
}
