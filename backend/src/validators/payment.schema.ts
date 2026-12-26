import { z } from "zod";

/** The registration is worked out from the order ID, so only that is needed. */
export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1, "Order ID is required."),
});

export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
