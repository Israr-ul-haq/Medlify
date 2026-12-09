import { randomInt } from "node:crypto";
import Stripe from "stripe";

import { planResources, quoteAddOns, type Quote } from "./model";

export function stripeClient() {
  const key = process.env.STRIPE_BILLING_KEY;
  if (!key || !/^[rs]k_test_/.test(key) || !process.env.STRIPE_BILLING_WEBHOOK_SECRET) return undefined;
  return new Stripe(key, { timeout: 8_000, maxNetworkRetries: 1 });
}

function identifier() {
  return "medlify-billing-" + Array.from({ length: 8 }, () => String.fromCharCode(97 + randomInt(26))).join("");
}

export function checkoutParams(input: { quote: Quote; reference: string; returnUrl: string; email?: string; integrationId: string }): Stripe.Checkout.SessionCreateParams {
  const { plan } = input.quote;
  const price = (label: string, amount: number, quantity: number) => ({
    price_data: { currency: plan.currency.toLowerCase(), product_data: { name: label }, recurring: { interval: plan.interval }, unit_amount: amount },
    quantity,
  });

  return {
    mode: "subscription",
    client_reference_id: input.reference,
    integration_identifier: input.integrationId,
    customer_email: input.email || undefined,
    subscription_data: { metadata: { medlify_billing_reference: input.reference } },
    line_items: [
      price(plan.name, plan.baseAmount, 1),
      ...quoteAddOns(input.quote).filter(({ amount }) => amount > 0).map(({ resource, units, amount }) => {
        const unit = planResources.find(({ id }) => id === resource)?.unit ?? resource;
        return price(`${plan.name} · Additional ${unit}`, amount, units);
      }),
    ],
    success_url: `${input.returnUrl}&status=returned`,
    cancel_url: `${input.returnUrl}&status=cancelled`,
  };
}

export { identifier as checkoutIdentifier };
