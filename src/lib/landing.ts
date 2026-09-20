import { PRODUCTS, type ProductKey } from "./products";
import { type OfferKey } from "./offers";

// The landing page tells one story: the buyer's journey. Each step is one product.
export const JOURNEY: {
  key: ProductKey; step: string; kicker: string; headline: string; body: string; bullets: string[];
}[] = [
  {
    key: "budget", step: "01", kicker: "Know your number",
    headline: "Turn “someday” into a date.",
    body: "Set your savings goal, track what comes in and goes out, and see exactly where your money is working for the down payment.",
    bullets: ["Income, spending and savings in one calm view", "Monthly limits by category, with progress bars", "See what's left over after every commitment"],
  },
  {
    key: "markets", step: "02", kicker: "Choose your place",
    headline: "Pick where to buy with data, not a hunch.",
    body: "Live Federal Reserve data on the economy, your own finances and the housing market, ranked state by state.",
    bullets: ["Rank every state on demand, supply and price growth", "Down payment and debt planner using today's mortgage rate", "Mortgage rates, inflation and jobs, always current"],
  },
  {
    key: "house", step: "03", kicker: "Make the purchase",
    headline: "From first offer to closing day, in order.",
    body: "A step-by-step pipeline for buying on your own terms, with the dependencies and deadlines already mapped out.",
    bullets: ["Offer, lender quotes, due diligence, closing, furnishing", "Know what must happen before each stage starts", "Set your own dates and add your own steps"],
  },
  {
    key: "business", step: "04", kicker: "Make it pay",
    headline: "Turn spare space into income, and keep every receipt.",
    body: "Run your house hack like the small business it is: costs, receipts, rent and a tax sheet that builds itself.",
    bullets: ["Track the true cost of the home, receipts attached", "Schedule E worksheet built from your own entries", "Direct vs. shared costs, and itemizing vs. standard deduction"],
  },
  {
    key: "home", step: "05", kicker: "Run it well",
    headline: "Keep the home, and the rental, in great shape.",
    body: "Chores, maintenance and everything you own or still want, organized room by room.",
    bullets: ["Recurring chores and maintenance by room", "A have / want catalog for every space", "Furnishing plan that fits your budget"],
  },
];

// Static class strings so Tailwind can see them.
export const ACCENT: Record<ProductKey, { text: string; chip: string; dot: string; bar: string; ring: string }> = {
  budget: { text: "text-emerald-700", chip: "bg-emerald-50 text-emerald-800", dot: "bg-emerald-500", bar: "bg-emerald-500", ring: "ring-emerald-200" },
  markets: { text: "text-indigo-700", chip: "bg-indigo-50 text-indigo-800", dot: "bg-indigo-500", bar: "bg-indigo-500", ring: "ring-indigo-200" },
  house: { text: "text-amber-800", chip: "bg-amber-50 text-amber-900", dot: "bg-gold", bar: "bg-gold", ring: "ring-amber-200" },
  business: { text: "text-rose-700", chip: "bg-rose-50 text-rose-800", dot: "bg-rose-500", bar: "bg-rose-500", ring: "ring-rose-200" },
  home: { text: "text-teal-700", chip: "bg-teal-50 text-teal-800", dot: "bg-teal-500", bar: "bg-teal-500", ring: "ring-teal-200" },
};

// Logged-in visitors go straight to the product. Everyone else signs up first, then lands there.
export const productHref = (key: ProductKey, loggedIn: boolean) =>
  loggedIn ? PRODUCTS[key].path : `/signup?next=${PRODUCTS[key].path}`;

export const safeNext = (v: unknown) => (typeof v === "string" && /^\/app(\/[\w-]*)*$/.test(v) ? v : "/app");

export const offerHref = (offer: OfferKey, loggedIn: boolean) =>
  loggedIn ? `/app/buy/${offer}` : `/signup?next=/app/buy/${offer}`;
