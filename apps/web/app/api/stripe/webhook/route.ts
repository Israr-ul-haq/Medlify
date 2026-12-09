import type Stripe from "stripe";

import { changeBilling, type BillingRecord } from "@/features/billing/store";
import { stripeClient } from "@/features/billing/stripe";

const idOf = (value?: string | { id: string } | null) => typeof value === "string" ? value : value?.id;

function applyPaidInvoice(record: BillingRecord, invoice: Stripe.Invoice) {
  if (record.state === "review" || record.state === "stopped") return;
  const paidUntil = Math.max(0, ...invoice.lines.data.map((line) => line.period.end)) * 1000;
  if (paidUntil > (record.paidThrough ?? 0) && invoice.status === "paid"
      && invoice.currency === record.quote.plan.currency.toLowerCase() && invoice.amount_paid >= record.quote.total) {
    record.lastInvoice = invoice.id;
    record.paidThrough = paidUntil;
    record.state = "paid";
  }
}

export async function POST(request: Request) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_BILLING_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!stripe || !secret || !signature) return new Response(null, { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (event.livemode) return new Response(null, { status: 400 });

  try {
    await changeBilling(async (billing) => {
      if (billing.events.includes(event.id)) return;
      const subscription = (id?: string) => id ? billing.records.find((item) => item.stripeSubscription === id) : undefined;

      switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded": {
          const session = event.data.object;
          const record = billing.records.find((item) => item.stripeSession === session.id);
          const subscriptionId = idOf(session.subscription);
          if (record && subscriptionId) {
            record.stripeSubscription = subscriptionId;
            const invoiceId = idOf(session.invoice);
            if (session.payment_status === "paid" && invoiceId && record.state === "pending") {
              applyPaidInvoice(record, await stripe.invoices.retrieve(invoiceId));
            }
          }
          break;
        }
        case "checkout.session.expired":
        case "checkout.session.async_payment_failed": {
          const record = billing.records.find((item) => item.stripeSession === event.data.object.id);
          if (record?.state === "pending" && !record.stripeSubscription) record.state = "stopped";
          break;
        }
        case "invoice.paid":
        case "invoice.payment_failed": {
          const invoice = event.data.object;
          const details = invoice.parent?.subscription_details;
          const subscriptionId = idOf(details?.subscription);
          if (!subscriptionId) break;
          const reference = details?.metadata?.medlify_billing_reference;
          const record = subscription(subscriptionId) ?? (reference ? billing.records.find((item) => item.id === reference && item.method === "stripe" && !item.stripeSubscription) : undefined);
          if (!record || record.state === "review" || record.state === "stopped") break;
          record.stripeSubscription = subscriptionId;
          if (event.type === "invoice.payment_failed") {
            if (invoice.id !== record.lastInvoice) record.state = "past_due";
            break;
          }
          applyPaidInvoice(record, invoice);
          break;
        }
        case "customer.subscription.updated":
        case "customer.subscription.deleted": {
          const value = event.data.object;
          const record = subscription(value.id) ?? billing.records.find((item) => !item.stripeSubscription && item.method === "stripe" && item.id === value.metadata.medlify_billing_reference);
          if (!record || (record.lastSubscriptionEvent ?? 0) > event.created || record.state === "review" || record.state === "stopped") break;
          record.stripeSubscription = value.id;
          record.lastSubscriptionEvent = event.created;
          if (event.type === "customer.subscription.deleted" || ["canceled", "unpaid", "paused", "incomplete_expired"].includes(value.status)) record.state = "stopped";
          break;
        }
        case "charge.refunded":
        case "charge.dispute.created":
        case "radar.early_fraud_warning.created": {
          const object = event.data.object;
          let payment = "payment_intent" in object ? idOf(object.payment_intent) : undefined;
          if (!payment && "charge" in object) {
            const charge = idOf(object.charge);
            if (charge) payment = idOf((await stripe.charges.retrieve(charge)).payment_intent);
          }
          if (!payment) break;
          const payments = await stripe.invoicePayments.list({ payment: { type: "payment_intent", payment_intent: payment }, limit: 20 });
          for (const entry of payments.data) {
            const invoiceId = idOf(entry.invoice);
            if (!invoiceId) continue;
            const invoice = await stripe.invoices.retrieve(invoiceId);
            const details = invoice.parent?.subscription_details;
            const reference = details?.metadata?.medlify_billing_reference;
            const record = subscription(idOf(details?.subscription)) ?? billing.records.find((item) => item.method === "stripe" && item.id === reference);
            if (record) record.state = "review";
          }
          break;
        }
      }
      billing.events.push(event.id);
      billing.events = billing.events.slice(-5000);
    });
    return Response.json({ received: true });
  } catch {
    return new Response(null, { status: 500 });
  }
}
