// The "Get The House" pipeline. Stages and tasks come from the Future House Hackers planning sheet.
export const HOUSE_STAGES = [
  {
    key: "offer",
    title: "Put an offer in on a house",
    dependsOn: null,
    tasks: [
      "Score each house based on values",
      "Tour key homes during each set of hours",
      "Make an offer under house value",
      "Send a prequalification letter to the realtor",
    ],
  },
  {
    key: "lender",
    title: "Gather documents for the lender to complete pre-approvals",
    dependsOn: "You need your final income/employment offer in writing, and your property offer accepted.",
    tasks: [
      "Get quote from Rocket Mortgage",
      "Get quote from PennyMac",
      "Get quote from Better Mortgage",
      "Get quote from a local credit union",
      "Send final information to your bank for a competitive interest rate",
    ],
  },
  {
    key: "diligence",
    title: "Start due diligence on the house",
    dependsOn: "The home needs to be selected and an inspector needs to be selected.",
    tasks: [
      "Get the appraisal",
      "Look for inspectors",
      "Renegotiation of the house rate",
    ],
  },
  {
    key: "close",
    title: "Get ready for close",
    dependsOn: null,
    tasks: [
      "Underwriting",
      "Find a lawyer",
      "Close on the house",
    ],
  },
  {
    key: "furnish",
    title: "Start shopping for furniture and fixtures",
    dependsOn: null,
    tasks: [
      "Shop for the bedrooms",
      "Shop for the kitchen",
    ],
  },
] as const;

export type HouseStageKey = (typeof HOUSE_STAGES)[number]["key"];
