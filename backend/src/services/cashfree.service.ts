import crypto from "crypto";
import { Cashfree, CFEnvironment } from "cashfree-pg";
import { env } from "../config/index.js";
import { ORDER_EXPIRY_MINUTES } from "./capacity.service.js";

/** Everything that talks to Cashfree lives in this file. */
const cashfree = new Cashfree(
  env.CASHFREE_ENVIRONMENT === "PRODUCTION" ? CFEnvironment.PRODUCTION : CFEnvironment.SANDBOX,
  env.CASHFREE_APP_ID,
  env.CASHFREE_SECRET_KEY,
);

export interface PaymentOrder {
  orderId: string;
  amount: number;
  currency: string;
  status: string;
  transactionId: string;
}

/** Cashfree allows 50 characters, which a long email address would exceed. */
function customerId(email: string): string {
  return `cust${crypto.createHash("sha256").update(email.toLowerCase().trim()).digest("hex").slice(0, 32)}`;
}

/** Order IDs carry the registration ID so the webhook can find the registration again. */
export function registrationIdFromOrder(orderId: string): string | null {
  const parts = orderId.split("_");
  return parts.length >= 3 && parts[0] === "ORDER" ? parts.slice(1, -1).join("_") : null;
}

export async function createPaymentOrder(details: {
  registrationId: string;
  amount: number;
  email: string;
  name: string;
  phone: string;
}): Promise<{ orderId: string; paymentSessionId: string }> {
  const siteUrl = env.FRONTEND_URL.split(",")[0].trim().replace(/\/$/, "");
  const { data } = await cashfree.PGCreateOrder({
    order_amount: details.amount,
    order_currency: "INR",
    order_id: `ORDER_${details.registrationId}_${Date.now()}`,
    order_expiry_time: new Date(Date.now() + ORDER_EXPIRY_MINUTES * 60_000).toISOString(),
    customer_details: {
      customer_id: customerId(details.email),
      customer_phone: details.phone,
      customer_email: details.email,
      customer_name: details.name,
    },
    order_meta: { return_url: `${siteUrl}/events?order_id={order_id}` },
  });
  return { orderId: data.order_id!, paymentSessionId: data.payment_session_id! };
}

export async function fetchPaymentOrder(orderId: string): Promise<PaymentOrder> {
  const { data } = await cashfree.PGFetchOrder(orderId);
  return {
    orderId,
    amount: Number(data.order_amount),
    currency: data.order_currency ?? "",
    status: data.order_status ?? "",
    transactionId: data.cf_order_id?.toString() || orderId,
  };
}

/** Throws if the signature is wrong. Returns null for events that are not successful payments. */
export function readPaymentWebhook(rawBody: string, signature: string, timestamp: string): PaymentOrder | null {
  cashfree.PGVerifyWebhookSignature(signature, rawBody, timestamp);
  const event = JSON.parse(rawBody);
  if (event.type !== "PAYMENT_SUCCESS_WEBHOOK") return null;
  const { order, payment } = event.data;
  return {
    orderId: order.order_id,
    amount: Number(order.order_amount),
    currency: order.order_currency,
    status: "PAID",
    transactionId: String(payment.cf_payment_id || order.cf_order_id || order.order_id),
  };
}
