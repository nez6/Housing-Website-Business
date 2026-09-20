import { type ProductKey } from "./products";

// The 12-month Program roadmap. Timing is a target, not a promise: it depends on the market, your finances and the seller.
export const PROGRAM_PHASES: { months: string; title: string; detail: string; tools: ProductKey[] }[] = [
  { months: "Months 1–2", title: "Get ready", detail: "Set your number, build your down payment plan, and choose the market that fits you.", tools: ["budget", "markets"] },
  { months: "Months 3–5", title: "Find it and make the offer", detail: "Score homes against your values, tour the finalists, compare lenders and make an offer.", tools: ["house"] },
  { months: "Month 6", title: "Close and move in", detail: "Due diligence, inspection, lawyer and closing, then you have the keys.", tools: ["house"] },
  { months: "Months 7–9", title: "Launch your house hack", detail: "Rent the extra space, start tracking every cost and receipt, and set up how the home runs.", tools: ["business", "home"] },
  { months: "Months 10–12", title: "Run it like a business", detail: "Steady the numbers, get your tax sheet in order, and put simple systems in place so it runs itself.", tools: ["business"] },
];

export const PROGRAM_INCLUDES = [
  ["A private community", "Other people doing the same thing, so you're never figuring it out alone."],
  ["Hand-holding at every milestone", "Personal guidance from Natalie through each phase, from your first number to your first rent check."],
  ["A clear 12-month roadmap", "Buy your home in about 6 months and have your business running by the end of the year."],
  ["All five tools, for life", "Budget Planner, Market Analytics, Get The House, House Hacking Business and Home Manager."],
];

export const PROGRAM_DISCLAIMER =
  "The timeline is a target, not a guarantee. Results vary with your market, finances and the seller. The Program is education and coaching. It is not legal, tax, financial or real estate brokerage advice, and you will work with licensed professionals for your purchase.";
