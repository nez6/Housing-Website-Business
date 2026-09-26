import { type ProductKey } from "./products";

// Testimonials and case studies shown on the public site.
//
// RULES: only publish real customers who gave permission, with their real results.
// Entries marked `sample: true` are placeholders: they show in development with a badge
// and are HIDDEN in production, so a placeholder can never go live by accident.
// To publish a real one: replace the text, delete `sample: true`.

export type Testimonial = {
  quote: string;
  name: string;
  role: string;         // e.g. "Physician, Austin TX"
  outcome?: string;     // one concrete result, e.g. "Closed 6 weeks faster"
  sample?: boolean;
};

export type Step = { title: string; detail: string; track?: { product: ProductKey; action: string } };

export type CaseStudy = {
  slug: string;
  title: string;
  who: string;          // who the buyer is
  where?: string;
  headline: string;     // the result, in one line
  image?: { src: string; alt: string; position?: string; caption?: string }; // optional photo, a file in public/
  before: string;       // where they started
  obstacle: string;     // what was in the way (the reader's own fear)
  approach: Step[];     // what they did, step by step, each with the product track that supports it
  results: { label: string; value: string }[];
  quote?: { text: string; name: string };
  sample?: boolean;
  // draft = a real story still being written. Shows in development with a badge and is HIDDEN in production, like sample.
  draft?: boolean;
  // "illustrative" = a clearly labeled composite that shows what is possible. Not a real customer.
  kind?: "illustrative";
};

export const TESTIMONIALS: Testimonial[] = [
  {
    quote: "Buying a house was the most stressful thing in my life. If I had a community - It would have helped me out so much!!",
    name: "Natalie Zachariah",
    role: "Founder · Project Manager, Durham NC",
  },
  // Add real customers here (with their permission). Placeholders can be marked `sample: true` to hide them in production.
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "this-could-be-you",
    kind: "illustrative",
    title: "This could be you",
    who: "You · Your job · Your location",
    headline: "From a $40,000 start to owning a duplex where a tenant covers most of the mortgage.",
    before:
      "You earn $180,000 a year, have $40,000 saved and pay $600 a month toward a car loan. You assume buying a home means paying an agent, waiting until the savings look bigger, and hoping the numbers work. No one has ever shown you the actual math.",
    obstacle:
      "\"I don't know how much I really need, or how long it will take, and I don't want to make the biggest purchase of my life on a guess.\" The gap between what you have and what a home costs feels fuzzy, so nothing moves.",
    approach: [
      {
        title: "Turn the fuzzy goal into a number",
        detail: "You target a $500,000 duplex with 20% down. That's $100,000 down plus about $15,000 in closing costs: $115,000 in total. With $40,000 saved, the gap is $75,000. At $2,500 saved per month, that's 30 months, and you now have a date.",
        track: { product: "budget", action: "Set a monthly savings limit and track income, spending and savings against it" },
      },
      {
        title: "Check the debt and payment before falling in love with a house",
        detail: "At today's 6.95% rate, a $400,000 loan is about $2,648 a month in principal and interest. That's 17.7% of your income for housing, and 21.7% with the car loan, comfortably inside the usual 28% and 36% lender guidelines.",
        track: { product: "markets", action: "Use the Down payment & debt planner with today's live mortgage rate" },
      },
      {
        title: "Pick the market with the data, not a hunch",
        detail: "You compare states on population growth, job growth, price growth and new supply, then narrows to the two that fit the \"buy\" profile: healthy jobs, and enough new homes that prices aren't running away.",
        track: { product: "markets", action: "Rank states by demand, supply and price, then drill into one" },
      },
      {
        title: "Run the purchase like a project",
        detail: "Score each house against values, tour the finalists, make an offer under asking, get quotes from several lenders, choose an inspector, find a lawyer, and close. Every stage has its dependencies and deadlines laid out, so nothing is missed.",
        track: { product: "house", action: "Follow the offer-to-close pipeline stage by stage" },
      },
      {
        title: "Live in one unit, rent the other",
        detail: "You move into one side and rents the other for $2,200 a month. That rent covers about 83% of the principal-and-interest payment (before taxes and insurance), so your own housing cost drops sharply.",
        track: { product: "business", action: "Log rent, every receipt and every cost. The tax sheet builds itself" },
      },
      {
        title: "Run the home well from day one",
        detail: "Chores, maintenance and furnishing go on one list, so the home stays in good shape and the rental stays in good standing.",
        track: { product: "home", action: "Keep chores, maintenance and a have/want catalog in one place" },
      },
    ],
    results: [
      { label: "Cash needed (20% + closing)", value: "$115,000" },
      { label: "Time to get there", value: "30 months" },
      { label: "Rent vs. P&I payment", value: "83% covered" },
    ],
    quote: undefined,
  },
  {
    slug: "natalie-zachariah-founder-case-study",
    title: "Natalie Zachariah: Founder Case Study",
    who: "Natalie Zachariah, Founder · engineer with a full-time job",
    headline: "At 24, bought a townhome and now pays about $400 a month.",
    image: { src: "/case-study-natalie.jpg", alt: "Natalie smiling in front of her townhome with two friends and her dog", position: "50% 38%" },
    before:
      "Natalie was 23, working full time as an engineer, and starting to think about owning a home. She began looking in Portland, then realized it wasn't her forever home and she wasn't growing in the area she wanted to grow. She pivoted, and her first deal became a home in North Carolina. She also wanted a part-time income to fall back on if she ever left her job. She had already rented out rooms in her own apartments, but she didn't think buying was achievable for her.",
    obstacle:
      "\"I couldn't define my value.\" She couldn't get a clear answer on whether it was a good buy, the monthly payment looked large and unattainable, and she caught herself wishing the economy would crash so rates would drop. She wasn't putting down 20%, so she worried about mortgage insurance (PMI). She worried she was overpaying, that the market wouldn't grow, and that the house would be too much work to take care of. She nearly pulled out three times.",
    approach: [
      {
        title: "Got educated, and found a community that had done it",
        detail: "She took a few classes and applied for a first-time homebuyer grant from Bank of America to feel comfortable. What finally moved her was a community of people who had already bought nearby, and seeing someone rent out rooms. She realized she'd done the same in her apartments, so she could do it in her own home.",
      },
      {
        title: "Saved $23,000 in about a year",
        detail: "She cut her housing costs by renting rooms in her apartments and stuck to the budget tracker she built. Together that got her to $23,000 in roughly a year.",
        track: { product: "budget", action: "Set a monthly savings limit and track income, spending and savings against it" },
      },
      {
        title: "Chose where to live with data, not fear",
        detail: "She listed her key requirements, looked at demand and key locations, and decided where she wanted to live and what environment she wanted around her. She settled on a growing area where the bank was offering subsidies, which was also a hedge against her fear of a market crash.",
        track: { product: "markets", action: "Rank places by demand, supply and price, then drill into one" },
      },
      {
        title: "Found the townhome and negotiated with a decision matrix",
        detail: "She found a new-build townhome on Zillow. To decide what it was worth to her, she weighted the factors that mattered and compared the result with the sticker price. The complex paid the agent, and the agent tried to add fees, such as a brokerage fee and HOA addendum fees, so she negotiated for herself to get the deal she wanted. From offer to closing took about a month.",
        track: { product: "house", action: "Score each house against what you value, then follow the offer-to-close pipeline" },
      },
      {
        title: "Set up the rooms and chose renters deliberately",
        detail: "It took about three months to buy and three months to set up the rental rooms. She found renters through Facebook, Duke List and Furnished Finders, wrote a profile of the renter she wanted for each room, and wouldn't accept anything less.",
        track: { product: "business", action: "Log rent, every receipt and every cost. The tax sheet builds itself" },
      },
      {
        title: "Ran the house with the tools she'd built",
        detail: "Installing cabinets with a drill on brand-new walls was as scary as the purchase, but the tools she'd built helped her take care of the home. She credits the team around her: a good inspector, lender, lawyer (\"very important\"), realtor and seller's side, plus a community and thorough due diligence.",
        track: { product: "home", action: "Keep chores, maintenance and a have/want catalog in one place" },
      },
    ],
    results: [
      { label: "Down payment", value: "$23,000" },
      { label: "Rent from two rooms", value: "$850 each" },
      { label: "Out of pocket per month", value: "About $400" },
      { label: "Purchase price", value: "$270,000" },
      { label: "Payment with escrow and taxes", value: "About $2,200" },
      { label: "Time to buy, then set up rooms", value: "3 + 3 months" },
    ],
    quote: { text: "Nothing in life happens without a little bit of risk. If you're scared to start, a good team and a community of good people is what makes you confident that even if the worst case happens, you will be okay.", name: "Natalie Zachariah" },
  },
];

// In production, placeholders never render.
export function visible<T extends { sample?: boolean; draft?: boolean }>(items: T[]): T[] {
  return process.env.NODE_ENV === "production" ? items.filter(i => !i.sample && !i.draft) : items;
}

export const RESULTS_DISCLAIMER =
  "Individual results vary and are not guaranteed. Stories reflect the experience of the customers named, shared with their permission. Nothing here is legal, tax, financial or real estate brokerage advice.";
