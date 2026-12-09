import type Stripe from "stripe";
import { db } from "./db";
import { COURSE_KEY, COURSE_PLAN, PRODUCTS, PRODUCT_KEYS, RENTER_KEY, RENTER_PLAN } from "./products";
import { OFFERS, type OfferKey } from "./offers";
import { stripe } from "./stripe";

// Price id -> product/plan/offer key, from the STRIPE_PRICE_* env vars.
function productForPrice(priceId: string | null | undefined): string | null {
  if (!priceId) return null;
  const envs: [string, string][] = [
    ...PRODUCT_KEYS.map(k => [k, PRODUCTS[k].priceEnv] as [string, string]),
    [COURSE_KEY, COURSE_PLAN.priceEnv],
    [RENTER_KEY, RENTER_PLAN.priceEnv],
    ...(Object.keys(OFFERS) as OfferKey[]).map(k => [k, OFFERS[k].priceEnv] as [string, string]),
  ];
  return envs.find(([, env]) => process.env[env] === priceId)?.[0] ?? null;
}

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : v?.id ?? null);

async function userFor(customerId: string | null, metaUserId?: string | null) {
  if (metaUserId) {
    const u = await db.user.findUnique({ where: { id: metaUserId }, select: { id: true } });
    if (u) return u.id;
  }
  if (!customerId) return null;
  return (await db.user.findUnique({ where: { stripeCustomerId: customerId }, select: { id: true } }))?.id ?? null;
}

// Subscription invoices: one row per invoice. A later "paid" overwrites an earlier "failed" (Stripe retried and it went through).
export async function recordInvoice(inv: Stripe.Invoice, outcome: "paid" | "failed") {
  if (!inv.id || inv.total <= 0) return; // skip $0 invoices (trials, 100% coupons)
  const meta = inv.subscription_details?.metadata ?? {};
  const product = meta.product || productForPrice(inv.lines?.data?.[0]?.price?.id);
  const userId = await userFor(idOf(inv.customer), meta.userId);
  const amount = outcome === "paid" ? inv.amount_paid : inv.amount_due;
  const paidAt = new Date(((outcome === "paid" ? inv.status_transitions?.paid_at : null) ?? inv.created) * 1000);
  const existing = await db.payment.findUnique({ where: { stripeId: inv.id } });
  if (existing && outcome === "failed" && existing.status !== "failed") return; // never downgrade a paid invoice
  const data = { userId, email: inv.customer_email, kind: "subscription", product, amount, currency: inv.currency, status: outcome, paymentIntentId: idOf(inv.payment_intent), paidAt };
  await db.payment.upsert({ where: { stripeId: inv.id }, create: { stripeId: inv.id, ...data }, update: data });
}

// One-time checkouts (Founders Deal, Program).
export async function recordCheckout(session: Stripe.Checkout.Session) {
  if (session.mode !== "payment" || session.payment_status !== "paid") return;
  const userId = await userFor(idOf(session.customer), session.metadata?.userId);
  const data = {
    userId, email: session.customer_details?.email ?? null, kind: "one_time", product: session.metadata?.offer ?? null,
    amount: session.amount_total ?? 0, currency: session.currency ?? "usd", paymentIntentId: idOf(session.payment_intent),
    paidAt: new Date(session.created * 1000),
  };
  await db.payment.upsert({ where: { stripeId: session.id }, create: { stripeId: session.id, status: "paid", ...data }, update: data });
}

export async function recordRefund(charge: Stripe.Charge) {
  const pi = idOf(charge.payment_intent);
  if (!pi) return;
  await db.payment.updateMany({
    where: { paymentIntentId: pi },
    data: { refunded: charge.amount_refunded, status: charge.refunded ? "refunded" : "partial_refund" },
  });
}

// Backfill from Stripe: anything paid before the webhook started recording, or missed while the app was down.
export async function syncFromStripe(max = 500) {
  let invoices = 0, checkouts = 0;
  for await (const inv of stripe().invoices.list({ limit: 100 })) {
    if (inv.status === "paid") { await recordInvoice(inv, "paid"); invoices++; }
    else if (inv.status === "open" && inv.attempt_count > 0) { await recordInvoice(inv, "failed"); invoices++; }
    if (invoices >= max) break;
  }
  for await (const s of stripe().checkout.sessions.list({ limit: 100 })) {
    if (s.mode === "payment" && s.payment_status === "paid") { await recordCheckout(s); checkouts++; }
    if (checkouts >= max) break;
  }
  for await (const ch of stripe().charges.list({ limit: 100 })) {
    if (ch.amount_refunded > 0) await recordRefund(ch);
  }
  return { invoices, checkouts };
}
