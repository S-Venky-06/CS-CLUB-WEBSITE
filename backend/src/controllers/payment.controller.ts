import type { Request, Response } from "express";
import {
  createPaymentOrder,
  fetchPaymentOrder,
  readPaymentWebhook,
  registrationIdFromOrder,
  type PaymentOrder,
} from "../services/cashfree.service.js";
import {
  checkRegistration,
  confirmPayment,
  isComplete,
  registerForFreeEvent,
  saveRegistration,
} from "../services/registration.service.js";
import { findAllRegistrations } from "../repositories/index.js";
import { ApiError, sendResponse } from "../utils/index.js";
import { HttpStatus } from "../constants/index.js";
import type { EventRegistrationInput } from "../validators/registration.schema.js";
import type { VerifyPaymentInput } from "../validators/payment.schema.js";

function logProviderError(action: string, error: any): void {
  console.error(`Cashfree ${action} error:`, error.response?.data || error.message);
}

/**
 * POST /api/v1/payments/create-order
 * Registers directly for a free event. For a paid one, saves the details as PENDING
 * and returns a payment session.
 */
export async function createOrder(req: Request, res: Response): Promise<void> {
  const user = req.session!.user!;
  const input = req.body as EventRegistrationInput;
  const { event, existing } = await checkRegistration(input, user.email);

  if (event.price === 0) {
    const { registrationId } = await registerForFreeEvent(event, input, user, existing);
    sendResponse(res, HttpStatus.CREATED, "Registration successful for free event.", {
      registrationId,
      paymentStatus: "FREE",
    });
    return;
  }

  if (existing && isComplete(existing)) {
    throw new ApiError(HttpStatus.CONFLICT, "You have already registered for this event.");
  }

  // Saved before the order is created, so the stored team always matches the price charged.
  const registration = await saveRegistration(input, user, "PENDING", existing);
  try {
    const order = await createPaymentOrder({
      registrationId: registration.registrationId,
      amount: event.price * registration.teamSize,
      email: registration.email,
      name: registration.name,
      phone: registration.phone,
    });
    sendResponse(res, HttpStatus.OK, "Order created successfully. Proceed to payment.", {
      registrationId: registration.registrationId,
      ...order,
    });
  } catch (error) {
    logProviderError("create order", error);
    throw new ApiError(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to initiate payment. Please try again.");
  }
}

/**
 * POST /api/v1/payments/verify
 * Checks an order with Cashfree and confirms the registration if it is paid.
 */
export async function verifyPayment(req: Request, res: Response): Promise<void> {
  const { orderId } = req.body as VerifyPaymentInput;
  const user = req.session!.user!;

  const registrationId = registrationIdFromOrder(orderId);
  const registration = (await findAllRegistrations()).find((reg) => reg.registrationId === registrationId);
  if (!registration || registration.email.toLowerCase().trim() !== user.email.toLowerCase().trim()) {
    throw new ApiError(HttpStatus.FORBIDDEN, "Registration does not belong to the authenticated user.");
  }

  let order: PaymentOrder;
  try {
    order = await fetchPaymentOrder(orderId);
  } catch (error) {
    logProviderError("fetch order", error);
    throw new ApiError(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to verify payment status.");
  }

  if (order.status !== "PAID") {
    sendResponse(res, HttpStatus.OK, `Payment status is ${order.status}.`, {
      orderStatus: order.status,
      registrationId,
    });
    return;
  }

  const paid = (await confirmPayment(registration, order)) === "CONFIRMED";
  res.status(HttpStatus.OK).json({
    success: paid,
    message: paid
      ? "Payment successful and registration confirmed."
      : "The amount paid does not match your current team size. Please contact the club to resolve this.",
    data: { orderStatus: paid ? "PAID" : "AMOUNT_MISMATCH", registrationId },
  });
}

/**
 * POST /api/v1/webhooks/cashfree
 * A bad signature gets 400. Anything that fails after that gets 500, so Cashfree retries.
 */
export async function cashfreeWebhook(req: Request, res: Response): Promise<void> {
  let order: PaymentOrder | null;
  try {
    order = readPaymentWebhook(
      req.body.toString(),
      req.headers["x-webhook-signature"] as string,
      req.headers["x-webhook-timestamp"] as string,
    );
  } catch (error) {
    console.error("Webhook verification failed:", (error as Error).message);
    res.status(HttpStatus.BAD_REQUEST).send("Webhook Verification Failed");
    return;
  }

  const registrationId = order && registrationIdFromOrder(order.orderId);
  if (order && registrationId) {
    const registration = (await findAllRegistrations()).find((reg) => reg.registrationId === registrationId);
    if (!registration) throw new Error(`Registration ${registrationId} not found for a paid order.`);
    // Mismatches are acknowledged too: a redelivered webhook would carry the same amount.
    await confirmPayment(registration, order);
  }
  res.status(HttpStatus.OK).send("OK");
}
