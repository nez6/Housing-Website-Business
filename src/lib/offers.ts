import { PRODUCTS, PRODUCT_KEYS } from "./products";

// Founders Deal is capped at this many buyers. Enforced at checkout (see founders.ts).
export const FOUNDERS_SEATS = 10;

// One-time offers, in addition to the per-tool monthly plans.
export const OFFERS = {
  lifetime: {
    name: "Founders Deal: Everything, once",
    price: 2000, // USD, one time. Must match the Stripe Price in priceEnv.
    priceEnv: "STRIPE_PRICE_LIFETIME",
    tagline: "Only 10 seats: all five tools for life, the buy-in-6-months course, 10 guided calls and help landing your first renter.",
    includes: [
      "All five tools, with no monthly fees, and lifetime access",
      "The course: buy your house in 6 months, then get renters in 6 months",
      "10 one-on-one calls of 15 minutes, spread across buying your home and setting up your house hack",
      "Help getting your first renter: we review your listing, rent price and screening criteria with you",
      "Lifetime access to any and all group calls",
    ],
  },
  program: {
    name: "The House Hacker Program",
    price: 6000, // USD, one time. Must match the Stripe Price in priceEnv.
    priceEnv: "STRIPE_PRICE_PROGRAM",
    tagline: "Community and hand-holding: buy your home in 6 months, run your business by year-end.",
    includes: ["Everything in the $2,000 plan", "Private community", "Guided support at every milestone", "A 12-month roadmap"],
  },
} as const;

export type OfferKey = keyof typeof OFFERS;
export const isOffer = (v: unknown): v is OfferKey => typeof v === "string" && v in OFFERS;

export const money = (n: number) => `$${n.toLocaleString("en-US")}`;
export const offerPrice = (k: OfferKey) => money(OFFERS[k].price);

// What all five tools cost separately each month, for the "pays for itself" comparison.
export const monthlyAllFive = PRODUCT_KEYS.reduce((sum, k) => sum + PRODUCTS[k].price, 0);
export const monthsToBreakEven = Math.ceil(OFFERS.lifetime.price / monthlyAllFive);
