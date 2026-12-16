import { headers } from "next/headers";

import { getEligiblePaymentMethods } from "@/lib/eligibility";
import { PRODUCT, type CartItem } from "@/lib/product";
import PlaceholderTestClient, { type Scenario } from "./PlaceholderTestClient";

/**
 * TEMPORARY test harness for react-paypal-js button placeholders.
 *
 * Query params:
 *   mode=raw      (default) mount buttons immediately, gated on the RAW
 *                 server eligibility response (no wait for the SDK)
 *   mode=gated    wait for usePayPal() eligibility behind a spinner (the
 *                 pattern /checkout uses today)
 *   mode=ungated  render every button with no eligibility check
 *   css=merchant  merchant CSS sizes the buttons (width 100%, height 55px)
 *   placeholder=off  buttonPlaceholder={false}
 *   csp=1         strict style-src CSP with a nonce (set by src/proxy.ts)
 *   nonce=0       with csp=1, do NOT pass cspNonce to the provider
 */
const PlaceholderTestPage = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) => {
  const params = await searchParams;
  const scenario: Scenario = {
    mode:
      params.mode === "gated" || params.mode === "ungated"
        ? params.mode
        : "raw",
    merchantCss: params.css === "merchant",
    placeholder: params.placeholder !== "off",
    passNonce: params.nonce !== "0",
  };

  const clientId = process.env.PAYPAL_SANDBOX_CLIENT_ID;
  if (!clientId) {
    throw new Error("PAYPAL_SANDBOX_CLIENT_ID is not defined");
  }

  const cart: CartItem = { sku: PRODUCT.sku, quantity: 1 };
  const eligibleMethodsResponse = await getEligiblePaymentMethods([cart]);
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <PlaceholderTestClient
      cart={cart}
      clientId={clientId}
      eligibleMethodsResponse={eligibleMethodsResponse}
      nonce={nonce}
      scenario={scenario}
    />
  );
};

export default PlaceholderTestPage;
