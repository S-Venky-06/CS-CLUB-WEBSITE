import type { Registration } from "../types/index.js";

/** Minutes a Cashfree order accepts new payment attempts. */
export const ORDER_EXPIRY_MINUTES = 20;

/**
 * Minutes an unpaid registration holds its place. Longer than the order expiry because
 * a payment started just before the order expires can still complete afterwards.
 */
const PENDING_HOLD_MINUTES = 30;

function holdsPlace(registration: Registration): boolean {
  if (registration.paymentStatus === "FAILED") return false;
  if (registration.paymentStatus !== "PENDING") return true;
  // registeredAt is refreshed on every checkout attempt, so retrying renews the hold.
  return Date.now() - Date.parse(registration.registeredAt) < PENDING_HOLD_MINUTES * 60_000;
}

/** Places held by paid, free and recent unpaid registrations. */
export function countPlacesTaken(registrations: Registration[], eventId: string): number {
  return registrations.filter((reg) => reg.eventId === eventId && holdsPlace(reg)).length;
}

/** Whether everyone else's registrations already fill the event. */
export function isEventFull(
  registrations: Registration[],
  event: { eventId: string; capacity: number },
  email: string,
): boolean {
  const normalizedEmail = email.toLowerCase().trim();
  const others = registrations.filter((reg) => reg.email.toLowerCase().trim() !== normalizedEmail);
  return countPlacesTaken(others, event.eventId) >= event.capacity;
}
