/** The only place the browser talks to Cashfree. The code is downloaded when someone pays. */
export async function openCheckout(paymentSessionId: string): Promise<"finished" | "redirecting"> {
  const { load } = await import("@cashfreepayments/cashfree-js");
  const cashfree = await load({
    mode: process.env.NEXT_PUBLIC_CASHFREE_ENVIRONMENT === "PRODUCTION" ? "production" : "sandbox",
  });
  if (!cashfree) throw new Error("The payment page did not load.");

  // An error here can also mean the window was closed after paying, so the caller
  // always checks the order instead of trusting this result.
  const result = await cashfree.checkout({ paymentSessionId, redirectTarget: "_modal" });
  return result?.redirect ? "redirecting" : "finished";
}
