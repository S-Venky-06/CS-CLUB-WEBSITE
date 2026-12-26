import {
  createRegistration,
  findRegistrationsByUser,
  findRegistrationContext,
  replacePendingRegistration,
  updatePaymentStatus,
} from "../repositories/index.js";
import { getEventDetails } from "./event.service.js";
import { isEventFull } from "./capacity.service.js";
import { sendRegistrationConfirmationEmail } from "./email.service.js";
import type { PaymentOrder } from "./cashfree.service.js";
import { ApiError } from "../utils/index.js";
import { runInBackground } from "../utils/runInBackground.js";
import { HttpStatus } from "../constants/index.js";
import type { Event, Registration } from "../types/index.js";
import type { EventRegistrationInput } from "../validators/registration.schema.js";

const COMPLETE = ["CONFIRMED", "SUCCESS", "FREE"];
export const isComplete = (registration: Registration) => COMPLETE.includes(registration.paymentStatus || "");

/**
 * The single set of rules for registering, shared by paid checkout and free registration.
 * `existing` is the person's earlier registration for this event, complete or unpaid.
 */
export async function checkRegistration(
  { eventId, teamSize }: Pick<EventRegistrationInput, "eventId" | "teamSize">,
  email: string,
): Promise<{ event: Event; existing: Registration | null }> {
  const { event, settings, registrations } = await findRegistrationContext(eventId);
  if (!event) throw new ApiError(HttpStatus.NOT_FOUND, "Event not found.");

  const normalizedEmail = email.toLowerCase().trim();
  const mine = registrations.filter(
    (reg) => reg.eventId === eventId && reg.email.toLowerCase().trim() === normalizedEmail,
  );
  const existing = mine.find(isComplete) ?? mine[0] ?? null;
  // Someone already registered must see that, even after registration closes.
  if (existing && isComplete(existing)) return { event, existing };

  if (!settings.registrationOpen) {
    throw new ApiError(HttpStatus.BAD_REQUEST, "Registrations are currently closed.");
  }
  if (event.status !== "active") {
    throw new ApiError(HttpStatus.BAD_REQUEST, "Registrations are not active for this event.");
  }
  const deadline = Date.parse(event.deadline);
  if (!Number.isFinite(deadline) || Date.now() >= deadline) {
    throw new ApiError(HttpStatus.BAD_REQUEST, "Registration deadline for this event has passed.");
  }
  if (isEventFull(registrations, event, email)) {
    throw new ApiError(HttpStatus.BAD_REQUEST, "This event is at full capacity.");
  }
  if (teamSize < event.teamMin || teamSize > event.teamMax) {
    const allowed = event.teamMin === event.teamMax ? `exactly ${event.teamMin}` : `${event.teamMin} to ${event.teamMax}`;
    throw new ApiError(HttpStatus.BAD_REQUEST, `This event is for teams of ${allowed}, counting the leader.`);
  }
  return { event, existing };
}

/** Saves the details, replacing the person's earlier unpaid attempt if there is one. */
export async function saveRegistration(
  input: EventRegistrationInput,
  user: { email: string; name: string },
  paymentStatus: "FREE" | "PENDING",
  existing: Registration | null,
): Promise<Registration> {
  const randomSuffix = Math.random().toString(36).substring(2, 10).toUpperCase();
  const registration: Registration = {
    ...input,
    registrationId: existing?.registrationId ?? `REG-${input.eventId.toUpperCase()}-${randomSuffix}`,
    email: user.email.toLowerCase().trim(),
    name: input.name || user.name || "Unknown",
    registeredAt: new Date().toISOString(),
    otherComments: input.otherComments || "",
    attendedMembers: [],
    paymentStatus,
  };
  if (existing) await replacePendingRegistration(registration);
  else await createRegistration(registration);
  return registration;
}

/** Registers for a free event. Repeating the request returns the registration already made. */
export async function registerForEvent(
  input: EventRegistrationInput,
  user: { email: string; name: string },
): Promise<Registration> {
  const { event, existing } = await checkRegistration(input, user.email);
  return registerForFreeEvent(event, input, user, existing);
}

export async function registerForFreeEvent(
  event: Event,
  input: EventRegistrationInput,
  user: { email: string; name: string },
  existing: Registration | null,
): Promise<Registration> {
  if (event.price !== 0) {
    throw new ApiError(HttpStatus.BAD_REQUEST, "Use the payment checkout to register for a paid event.");
  }
  if (existing && isComplete(existing)) return existing;

  const registration = await saveRegistration(input, user, "FREE", existing);
  runInBackground(sendRegistrationConfirmationEmail(registration, event.title, { once: true }));
  return registration;
}

/**
 * Confirms a paid order. The browser and the Cashfree webhook both call this for the same
 * payment, so an already confirmed registration is left alone and no second email is sent.
 *
 * A retry can change the team while an older, cheaper order is still payable, so the
 * order only counts if it covers the team on file.
 */
export async function confirmPayment(
  registration: Registration,
  order: PaymentOrder,
): Promise<"CONFIRMED" | "AMOUNT_MISMATCH"> {
  if (isComplete(registration)) return "CONFIRMED";

  const event = await getEventDetails(registration.eventId);
  const expected = event.price * registration.teamSize;
  if (order.currency !== "INR" || !(order.amount >= expected)) {
    console.error(
      `[PAYMENT] Order ${order.orderId} paid ${order.amount} ${order.currency}, but registration ` +
      `${registration.registrationId} needs ${expected} INR for ${registration.teamSize} member(s). Left unconfirmed for manual review.`,
    );
    return "AMOUNT_MISMATCH";
  }

  await updatePaymentStatus(registration.registrationId, "CONFIRMED", order.transactionId);
  runInBackground(sendRegistrationConfirmationEmail(
    { ...registration, paymentStatus: "CONFIRMED", transactionId: order.transactionId },
    event.title,
    { once: true },
  ));
  return "CONFIRMED";
}

/** Fetches all registrations associated with a specific user email. */
export async function getUserRegistrations(email: string): Promise<Registration[]> {
  return findRegistrationsByUser(email);
}
