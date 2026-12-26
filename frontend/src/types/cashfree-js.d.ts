declare module "@cashfreepayments/cashfree-js" {
  interface CheckoutResult {
    error?: { message: string };
    redirect?: boolean;
    paymentDetails?: unknown;
  }

  interface Cashfree {
    checkout(options: { paymentSessionId: string; redirectTarget: "_modal" | "_self" }): Promise<CheckoutResult>;
  }

  export function load(config: { mode: "sandbox" | "production" }): Promise<Cashfree | null>;
}
