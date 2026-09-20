import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { COURSE_KEY, COURSE_PLAN, PRODUCTS, RENTER_KEY, RENTER_PLAN, isProduct } from "@/lib/products";
import { OFFERS, isOffer } from "@/lib/offers";
import { appUrl, stripe } from "@/lib/stripe";
import { foundersSeatsLeft } from "@/lib/founders";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${appUrl()}/login`, 303);

  const form = await req.formData();
  const product = form.get("product");
  const offer = form.get("offer");
  const priceEnv = isOffer(offer) ? OFFERS[offer].priceEnv : isProduct(product) ? PRODUCTS[product].priceEnv : product === COURSE_KEY ? COURSE_PLAN.priceEnv : product === RENTER_KEY ? RENTER_PLAN.priceEnv : null;
  if (!priceEnv) return NextResponse.json({ error: "Unknown product or offer" }, { status: 400 });
  const price = process.env[priceEnv];
  if (!price) return NextResponse.json({ error: `${priceEnv} is not configured` }, { status: 500 });

  if (offer === "lifetime" && (await foundersSeatsLeft()) <= 0) return NextResponse.redirect(`${appUrl()}/app/buy/lifetime`, 303);

  let customer = user.stripeCustomerId;
  if (!customer) {
    customer = (await stripe().customers.create({ email: user.email, name: user.name ?? undefined, metadata: { userId: user.id } })).id;
    await db.user.update({ where: { id: user.id }, data: { stripeCustomerId: customer } });
  }

  // The webhook reads this metadata to know who bought what.
  const session = isOffer(offer)
    ? await stripe().checkout.sessions.create({
        mode: "payment",
        customer,
        line_items: [{ price, quantity: 1 }],
        metadata: { userId: user.id, offer },
        payment_intent_data: { metadata: { userId: user.id, offer } },
        invoice_creation: { enabled: true },
        success_url: `${appUrl()}/app?purchased=${offer}`,
        cancel_url: `${appUrl()}/app/buy/${offer}`,
        allow_promotion_codes: true,
      })
    : await stripe().checkout.sessions.create({
        mode: "subscription",
        customer,
        line_items: [{ price, quantity: 1 }],
        subscription_data: { metadata: { userId: user.id, product: String(product) } },
        success_url: `${appUrl()}${product === COURSE_KEY ? "/app/course" : product === RENTER_KEY ? "/app/renter" : `/app?subscribed=${product}`}`,
        cancel_url: `${appUrl()}${product === COURSE_KEY ? "/app/course" : product === RENTER_KEY ? "/app/renter" : "/app"}`,
        allow_promotion_codes: true,
      });
  return NextResponse.redirect(session.url!, 303);
}
