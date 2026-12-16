"use client";

import {
  PayPalProvider,
  PayPalOneTimePaymentButton,
  VenmoOneTimePaymentButton,
  PayLaterOneTimePaymentButton,
  PayPalGuestPaymentButton,
  usePayPal,
  INSTANCE_LOADING_STATE,
  type FindEligiblePaymentMethodsResponse,
} from "@paypal/react-paypal-js";
import { type CartItem } from "@/lib/product";
import { createOrder } from "@/actions/paypal";

export type Scenario = {
  mode: "raw" | "gated" | "ungated";
  merchantCss: boolean;
  placeholder: boolean;
  passNonce: boolean;
};

// Raw-response check, usable before the SDK loads. Optimistic for Venmo: the
// SDK also hides Venmo on some mobile browsers.
const RAW_KEYS = {
  paypal: "paypal",
  venmo: "venmo",
  paylater: "paypal_pay_later",
  card: "basic_cards",
} as const;

const Buttons = ({
  cart,
  scenario,
  eligibleMethodsResponse,
}: {
  cart: CartItem;
  scenario: Scenario;
  eligibleMethodsResponse: FindEligiblePaymentMethodsResponse;
}) => {
  const { loadingStatus, eligiblePaymentMethods } = usePayPal();
  const createOrderFn = () =>
    createOrder([{ sku: cart.sku, quantity: cart.quantity }]);
  const callbacks = {
    createOrder: createOrderFn,
    onApprove: async () => console.log("[placeholder-test] approved"),
  };

  let isEligible: (key: keyof typeof RAW_KEYS) => boolean;
  if (scenario.mode === "ungated") {
    isEligible = () => true;
  } else if (scenario.mode === "raw") {
    const methods = eligibleMethodsResponse.eligible_methods as Record<
      string,
      unknown
    >;
    isEligible = (key) => Boolean(methods[RAW_KEYS[key]]);
  } else {
    if (loadingStatus === INSTANCE_LOADING_STATE.PENDING) {
      return (
        <div data-testid="spinner" className="py-8 text-center text-sm">
          Loading payment methods...
        </div>
      );
    }
    isEligible = (key) => Boolean(eligiblePaymentMethods?.isEligible(key));
  }

  return (
    <div data-testid="buttons" className="flex flex-col gap-3">
      {isEligible("paypal") && (
        <PayPalOneTimePaymentButton presentationMode="auto" {...callbacks} />
      )}
      {isEligible("venmo") && (
        <VenmoOneTimePaymentButton presentationMode="auto" {...callbacks} />
      )}
      {isEligible("paylater") && (
        <PayLaterOneTimePaymentButton presentationMode="auto" {...callbacks} />
      )}
      {isEligible("card") && <PayPalGuestPaymentButton {...callbacks} />}
    </div>
  );
};

const MERCHANT_CSS = `
paypal-button, venmo-button, paypal-pay-later-button, paypal-basic-card-button,
paypal-basic-card-container, [data-paypal-button-placeholder] {
  width: 100%;
  height: 55px;
}
paypal-basic-card-container { height: auto; }
`;

const PlaceholderTestClient = ({
  cart,
  clientId,
  eligibleMethodsResponse,
  nonce,
  scenario,
}: {
  cart: CartItem;
  clientId: string;
  eligibleMethodsResponse: FindEligiblePaymentMethodsResponse;
  nonce?: string;
  scenario: Scenario;
}) => (
  <main className="flex-1 px-6 py-10">
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-semibold mb-2">Placeholder test</h1>
      <pre className="text-xs mb-6" data-testid="scenario">
        {JSON.stringify(scenario)}
      </pre>
      {scenario.merchantCss && (
        <style nonce={nonce} dangerouslySetInnerHTML={{ __html: MERCHANT_CSS }} />
      )}
      <PayPalProvider
        environment="sandbox"
        clientId={clientId}
        eligibleMethodsResponse={eligibleMethodsResponse}
        components={[
          "paypal-payments",
          "venmo-payments",
          "paypal-guest-payments",
        ]}
        pageType="checkout"
        buttonPlaceholder={scenario.placeholder}
        cspNonce={scenario.passNonce ? nonce : undefined}
      >
        <Buttons
          cart={cart}
          scenario={scenario}
          eligibleMethodsResponse={eligibleMethodsResponse}
        />
      </PayPalProvider>
      {/* Content below the buttons, like Wix's email field */}
      <label className="block mt-6 text-sm" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        data-testid="email"
        className="w-full border rounded px-3 py-2"
        placeholder="you@example.com"
      />
    </div>
  </main>
);

export default PlaceholderTestClient;
