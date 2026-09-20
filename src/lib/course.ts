import { type ProductKey } from "./products";
import { CONTENT } from "./course-content";

type LessonOutline = {
  month: string;
  title: string;
  goal: string;          // what is true when the lesson is done
  steps: string[];
  watchOut?: string;     // the common mistake
  tools?: ProductKey[];  // app tools that support the lesson
};

// The written lesson: why it matters, the teaching, and prompts the student answers for themselves.
type LessonContent = { intro: string; sections: { heading: string; text: string }[]; worksheet: string[] };
export type Lesson = LessonOutline & LessonContent & { slug: string };
export type Part = { title: string; window: string; summary: string; lessons: Lesson[] };
type PartOutline = Omit<Part, "lessons"> & { lessons: LessonOutline[] };

// "Buy in 6 months, get renters in 6 months." Timing is a target, not a promise.
const OUTLINE: PartOutline[] = [
  {
    title: "Part 1: Buy your house in 6 months",
    window: "Months 1–6",
    summary: "From a fuzzy goal to keys in hand, with the numbers checked before you fall in love with a house.",
    lessons: [
      {
        month: "Month 1", title: "Know your number", tools: ["budget", "markets"],
        goal: "You have a target price, a cash-needed figure and a date.",
        steps: [
          "Pick a target price and a down payment percentage. Owner-occupied 2–4 unit homes can often be bought with far less than 20% down (FHA programs go as low as 3.5%, some conventional loans 5%). Confirm what you qualify for with lenders.",
          "Add closing costs (plan on roughly 2–5% of the price) to get your total cash needed.",
          "Run your numbers in the Down payment & debt planner and set the monthly savings amount in the Budget Planner.",
          "Pull your credit reports, fix errors and list every debt. Your debt-to-income ratio shapes what a lender will approve.",
        ],
        watchOut: "Saving the down payment and forgetting reserves. Keep cash for repairs and vacancy after closing.",
      },
      {
        month: "Month 2", title: "Choose your market and get pre-approved", tools: ["markets"],
        goal: "You have a short list of places and a pre-approval letter.",
        steps: [
          "Use the state and market rankings to narrow where you'll look, then check city rules on renting out a unit.",
          "Talk to at least three lenders. Compare rate, points, fees and the loan program, not just the headline rate.",
          "Ask each lender how they count expected rent from the other units toward your qualifying income.",
          "Get a written pre-approval so sellers take your offers seriously.",
        ],
        watchOut: "Assuming the first lender's quote is the market rate. Quotes vary meaningfully.",
      },
      {
        month: "Month 3", title: "Find the house and analyze it", tools: ["house"],
        goal: "You've scored and toured a handful of finalists and know each one's real monthly cost.",
        steps: [
          "Write down what you value and how much each matters, then score each house in the decision matrix. The weighted total shows your best fit.",
          "For every finalist, estimate: mortgage, taxes, insurance, repairs, vacancy and the rent the other unit can realistically earn.",
          "Check rent comps for the unit(s) you'd rent out, not the seller's number.",
          "Tour finalists twice, once at a different time of day.",
        ],
        watchOut: "Using the seller's or listing agent's rent estimate instead of your own comps.",
      },
      {
        month: "Month 4", title: "Make the offer and negotiate", tools: ["house"],
        goal: "You have an accepted offer under contract.",
        steps: [
          "Decide your maximum price from your numbers before you make the first offer.",
          "Understand earnest money, contingencies (inspection, financing, appraisal) and what each protects you from.",
          "Work with a real estate attorney or agent as your state requires to draft and review the contract.",
          "Negotiate price and repairs based on facts (comps, inspection findings), not emotion.",
        ],
        watchOut: "Waiving contingencies to win the house. It removes your exits if something goes wrong.",
      },
      {
        month: "Month 5", title: "Due diligence", tools: ["house"],
        goal: "You know exactly what you're buying and the loan is moving.",
        steps: [
          "Hire a licensed inspector and attend the inspection. Ask about the roof, foundation, electrical, plumbing and HVAC.",
          "Get insurance quotes early, including a policy that covers the rental unit.",
          "For a home with existing tenants: read the leases, confirm rents and deposits, and ask for an estoppel or tenant statement.",
          "Confirm the home can legally be rented as configured (zoning, permits, registration, lead-paint rules for pre-1978 homes).",
          "Respond to lender requests quickly, and don't open new credit or make big purchases.",
        ],
        watchOut: "Skipping the legal check on the rental unit. An illegal unit can be uninsurable and unrentable.",
      },
      {
        month: "Month 6", title: "Close and move in", tools: ["house", "home"],
        goal: "You have the keys and the house is safe and ready to occupy.",
        steps: [
          "Review your final closing figures against the lender's estimate and ask about anything that changed.",
          "Do the final walkthrough with your inspection report in hand.",
          "Set up utilities, insurance and a separate bank account for the property.",
          "Change the locks, test smoke and CO detectors, and start your maintenance list in the Home Manager.",
        ],
        watchOut: "Signing before checking the numbers. Read every line of the closing statement.",
      },
    ],
  },
  {
    title: "Part 2: Get renters in 6 months",
    window: "Months 7–12",
    summary: "Get the space rentable, priced and filled with a good renter, then run it as a small business.",
    lessons: [
      {
        month: "Month 7", title: "Get the unit rent-ready", tools: ["business", "home"],
        goal: "The unit is legal, safe, clean and ready to show.",
        steps: [
          "Register or license the rental if your city requires it, and confirm your landlord insurance is in force.",
          "Fix safety items first: smoke and CO detectors, locks, egress, working heat and hot water.",
          "Make cosmetic fixes with the best return: paint, deep clean, lighting, and a clear layout.",
          "Set up the property in the House Hacking Business tool and start logging costs with receipts from day one.",
        ],
        watchOut: "Spending on upgrades the rent won't cover. Match improvements to what your comps support.",
      },
      {
        month: "Month 8", title: "Price and list it", tools: ["business"],
        goal: "Your listing is live and getting inquiries.",
        steps: [
          "Price from comps in the same area, size and condition. A slightly lower price that fills fast usually beats a high price that sits vacant.",
          "Take bright, honest photos of every room, and write a listing that states rent, deposit, lease length, utilities and pet policy.",
          "List on the major rental sites, and tell your network.",
          "Follow fair housing rules in every ad and conversation: describe the unit, never the type of person you want.",
        ],
        watchOut: "Ad wording that steers away protected groups, even unintentionally.",
      },
      {
        month: "Month 9", title: "Screen and choose your first renter", tools: ["business"],
        goal: "You've chosen a qualified renter using written, consistent criteria.",
        steps: [
          "Write your screening criteria down before you show the unit (income multiple, credit and rental history, references) and apply them to everyone the same way.",
          "Verify income, run a credit and background check through a compliant service with the applicant's consent, and call prior landlords.",
          "Because you live in the house, also ask yourself whether you can live alongside this person, without breaking fair housing rules.",
          "If you decline an applicant based on a credit report, follow the required adverse-action notice steps.",
        ],
        watchOut: "Choosing on a gut feeling instead of criteria you can defend.",
      },
      {
        month: "Month 10", title: "Lease, deposit and move-in", tools: ["business"],
        goal: "A signed lease, a collected deposit and a documented move-in.",
        steps: [
          "Use a lease that follows your state and city rules (deposit limits, required disclosures, notice periods). Have an attorney review your template once.",
          "Hold the deposit as your state requires, and give the required receipt.",
          "Complete a written move-in inspection with photos, signed by both of you.",
          "Set up rent collection and log the first rent payment in the House Hacking Business tool.",
        ],
        watchOut: "Using a generic lease that isn't valid in your state.",
      },
      {
        month: "Month 11", title: "Track it and get tax-ready", tools: ["business"],
        goal: "Every cost and payment is recorded and your tax sheet is filling itself in.",
        steps: [
          "Log each expense with its receipt and mark it rental, shared or personal so shared costs split by your rental percentage.",
          "Separate repairs (expensed) from capital improvements (depreciated).",
          "Review the Schedule E worksheet and the CSV export, then take it to a CPA to confirm depreciation, deductions and estimated taxes.",
        ],
        watchOut: "Mixing personal and rental spending in one account.",
      },
      {
        month: "Month 12", title: "Run it as a business", tools: ["business", "home"],
        goal: "Simple systems keep the rental steady and your numbers on target.",
        steps: [
          "Compare actual income and costs to the plan you made before buying, and adjust.",
          "Set a maintenance calendar and a reserve fund, and respond to repair requests promptly.",
          "Plan the renewal: decide on rent, send notice on time and keep good renters.",
          "Decide what's next: another unit, a bigger property or paying down the loan.",
        ],
      },
    ],
  },
];

// Outline + written content = the course. Lesson numbers run 1–12 across both parts.
let n = 0;
export const COURSE: Part[] = OUTLINE.map(part => ({
  ...part,
  lessons: part.lessons.map(l => { n++; return { ...l, slug: `month-${n}`, ...CONTENT[n] }; }),
}));
export const ALL_LESSONS = COURSE.flatMap(p => p.lessons);

// The Founders Deal promise about the first renter. Keep it accurate: help, not a guarantee.
export const FIRST_RENTER_HELP = {
  title: "We help you get your first renter",
  body: "Around Months 7–9, use your guided calls to review your listing, your rent price and your screening criteria with Natalie, and talk through the applicants you've received before you choose.",
  fine: "We coach you through the process. We don't find, screen or place tenants for you, and we can't guarantee a renter or a date.",
};

export const COURSE_DISCLAIMER =
  "The timeline is a target, not a guarantee, and depends on your market, finances and the seller. This course is education. It is not legal, tax, financial or real estate brokerage advice. Loan programs, landlord-tenant and fair housing laws vary by state and city, so work with licensed professionals for your purchase, your lease and your taxes.";
