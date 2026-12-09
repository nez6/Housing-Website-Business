import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { COURSE_KEY, RENTER_KEY, isProduct } from "@/lib/products";
import { isOffer } from "@/lib/offers";
import { stripe } from "@/lib/stripe";
import { recordCheckout, recordInvoice, recordRefund } from "@/lib/payments";

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) return NextResponse.json({ error: "Not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    // Signature verification needs the raw body.
    event = stripe().webhooks.constructEvent(await req.text(), signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type.startsWith("customer.subscription.")) {
    const sub = event.data.object as Stripe.Subscription;
    const { userId, product } = sub.metadata;
    if (userId && (isProduct(product) || product === COURSE_KEY || product === RENTER_KEY)) {
      const status = event.type === "customer.subscription.deleted" ? "canceled" : sub.status;
      await db.subscription.upsert({
        where: { userId_product: { userId, product } },
        create: { userId, product, status, stripeSubscriptionId: sub.id },
        update: { status, stripeSubscriptionId: sub.id },
      });
    }
  }
  // One-time purchases: grant access when the payment has actually succeeded.
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    const { userId, offer } = session.metadata ?? {};
    if (session.mode === "payment" && session.payment_status === "paid" && userId && isOffer(offer)) {
      const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
      await db.purchase.upsert({
        where: { stripeSessionId: session.id },
        create: { userId, offer, status: "paid", stripeSessionId: session.id, paymentIntentId },
        update: { status: "paid", paymentIntentId },
      });
    }
    await recordCheckout(session);
  }

  // Each monthly charge, for the admin payments view. Stripe charges saved cards automatically and retries failures.
  if (event.type === "invoice.paid") await recordInvoice(event.data.object as Stripe.Invoice, "paid");
  if (event.type === "invoice.payment_failed") await recordInvoice(event.data.object as Stripe.Invoice, "failed");

  // A full refund removes the access it paid for.
  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    if (charge.refunded && pi) await db.purchase.updateMany({ where: { paymentIntentId: pi }, data: { status: "refunded" } });
    await recordRefund(charge);
  }

  return NextResponse.json({ received: true });
}
