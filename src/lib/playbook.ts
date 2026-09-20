import { type ProductKey } from "./products";

export type PlaybookStep = {
  title: string;
  intro: string;
  points: string[];
  cta?: { label: string; href: string };
  tools?: ProductKey[];
  watchOut?: string;
};

// For people who rent today: house hack the place you rent, save the down payment faster, then buy.
export const PLAYBOOK_INTRO =
  "You don't have to own a home to start house hacking. If you rent a place with extra bedrooms and share it, your own housing cost drops, and the difference goes straight into your down payment fund. This playbook takes you from renting to buying with a plan.";

export const PLAYBOOK: PlaybookStep[] = [
  {
    title: "1. Set the number you're saving toward",
    intro: "A down payment fund with no target drifts. Start by knowing the exact figure and date.",
    points: [
      "Pick a target home price and down payment percentage, then add closing costs and reserves.",
      "Enter your savings and salary in the free down payment planner to see your years-to-save estimate.",
      "Decide how much of each paycheck goes to savings, and set it up as an automatic transfer into a high-yield savings account.",
    ],
    cta: { label: "Open the free planner", href: "/planner" },
    tools: ["budget"],
  },
  {
    title: "2. Choose where to live with the decision matrix",
    intro: "Where you rent decides how much you can save. Don't choose on the listing photos. Choose on what you value, weighted by how much it matters.",
    points: [
      "List what you value (cost, commute, safety, layout and privacy for roommates, light, walkability) and give each an importance from 1 to 10.",
      "Add three to five real candidate places, including the monthly cost of each.",
      "Score every place from 0 to 10 on every criterion, and read the weighted total. The highest score is your best fit.",
      "If two places are close, look at the criteria you weighted highest, and go back for a second visit before you sign.",
    ],
    cta: { label: "Open the decision matrix", href: "/app/house/matrix" },
    tools: ["house"],
    watchOut: "Weighting cost as a 3 to justify a place you already love. Set your weights before you score.",
  },
  {
    title: "3. Make the roommate math work",
    intro: "House hacking as a renter means your share of the rent is lower than what you'd pay alone. Work out how much lower before you commit.",
    points: [
      "Take the total rent and utilities, and divide them by the number of people. Compare that with what a place of your own would cost.",
      "The difference is your monthly boost to savings. Add it to your planner's monthly saving to see how many months it removes.",
      "Consider a lease with a larger, better-located place rather than a cheaper, smaller one. The extra rooms are what lower your share.",
      "Keep a cushion for an empty room, because a departing roommate can raise your share overnight.",
    ],
    tools: ["budget"],
    watchOut: "Counting on the best case. Plan the numbers as if one room will sit empty part of the year.",
  },
  {
    title: "4. Check the lease and set the ground rules",
    intro: "Sharing a rental has legal and social risks. A few conversations and a written agreement prevent most of them.",
    points: [
      "Read your lease. Many leases restrict subletting or adding occupants, so get your landlord's written permission first.",
      "Prefer that every roommate is on the lease, or has a written agreement with you. Ask a local attorney or tenant organization how your state treats each arrangement.",
      "Write a roommate agreement covering rent, utilities, deposits, guests, quiet hours, chores and what happens if someone leaves.",
      "Screen roommates the same way for everyone, using written criteria, and follow fair housing rules. Some exemptions for shared homes vary by place, so check your local rules.",
    ],
    watchOut: "Subletting without your landlord's permission. It can be a lease violation and put your housing and your deposit at risk.",
  },
  {
    title: "5. Save on autopilot and track it",
    intro: "The plan works when the savings happen without a decision every month.",
    points: [
      "Send your savings to a high-yield savings account by automatic transfer on payday.",
      "Log income, rent, utilities and savings in the Budget Planner so you can see your real monthly saving.",
      "Every month, update the planner with your new balance and see whether your date is moving closer.",
      "Keep your credit strong: pay on time, keep card balances low and avoid new debt.",
    ],
    tools: ["budget"],
  },
  {
    title: "6. Graduate: buy your own house hack",
    intro: "When the fund reaches your number, you are ready to move from renting to owning, using what you learned.",
    points: [
      "Re-run the decision matrix with houses instead of rentals, using the same values so your choice stays consistent.",
      "Follow the Get The House pipeline from offer to closing, and the course's Part 1 for the purchase.",
      "Then use Part 2 to rent your extra space, so the house pays you back.",
    ],
    cta: { label: "Open Get The House", href: "/app/house" },
    tools: ["house"],
  },
];

export const PLAYBOOK_DISCLAIMER =
  "Education only. It is not legal, tax, financial or real estate brokerage advice. Lease terms, subletting rules, roommate and fair housing laws vary by state and city, so check your lease and local rules and talk to licensed professionals.";
