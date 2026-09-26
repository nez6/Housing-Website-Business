import type { CreditBand } from "./rate-estimate";

// Government-backed (and GSE-backed) low-down-payment programs, general facts only.
// Every number here is a common published guideline, not a guarantee: lenders layer their own
// requirements on top, and limits change. Sourced from the agencies' own sites, linked below.
export type GovProgram = {
  key: string; name: string; backer: string; minDown: string; minCredit: string; who: string; note: string; sourceUrl: string;
  matches: (i: { credit: CreditBand; downPct: number }) => boolean;
};

export const GOV_PROGRAMS: GovProgram[] = [
  {
    key: "fha", name: "FHA loan", backer: "Insured by HUD (the FHA)",
    minDown: "3.5% (with a 580+ score); some lenders allow 10% down with a 500-579 score",
    minCredit: "500-580, depending on down payment",
    who: "Buyers with a limited credit history or a smaller down payment.",
    note: "Carries an upfront and an ongoing mortgage insurance premium (MIP) that often does not cancel the way conventional PMI can.",
    sourceUrl: "https://www.hud.gov/helping-americans/loans",
    matches: i => i.credit === "620" || i.credit === "unsure" || i.downPct < 10,
  },
  {
    key: "va", name: "VA loan", backer: "Guaranteed by the Department of Veterans Affairs",
    minDown: "0% for most eligible borrowers", minCredit: "No VA minimum; lenders often look for 580-620+",
    who: "Eligible veterans, active-duty service members, and some surviving spouses.",
    note: "No monthly mortgage insurance. A funding fee usually applies (often financeable, sometimes waived for a service-connected disability).",
    sourceUrl: "https://www.va.gov/housing-assistance/home-loans/",
    matches: () => true, // eligibility is about service history, not credit or down payment
  },
  {
    key: "usda", name: "USDA Rural Development loan", backer: "Guaranteed by the USDA",
    minDown: "0%", minCredit: "No USDA minimum; lenders often look for 640+",
    who: "Buyers in USDA-eligible rural and some suburban areas, under the area's income limit (commonly around 115% of the area median income).",
    note: "Both the property and your household income must qualify. Check the address on USDA's eligibility map before counting on this one.",
    sourceUrl: "https://www.rd.usda.gov/programs-services/single-family-housing-programs",
    matches: i => i.downPct <= 5,
  },
  {
    key: "conventional97", name: "Conventional 97 / HomeReady / Home Possible", backer: "Fannie Mae and Freddie Mac (GSE-backed, not government-insured)",
    minDown: "3%", minCredit: "Typically 620+",
    who: "Buyers with steady credit who want to avoid FHA's mortgage insurance rules. Some versions have area income limits.",
    note: "Private mortgage insurance (PMI) applies below 20% down, but it can cancel once you reach 20% equity, unlike most FHA insurance.",
    sourceUrl: "https://www.consumerfinance.gov/owning-a-home/",
    matches: i => i.credit === "740" || i.credit === "700",
  },
];

export const GOV_DISCLAIMER =
  "General information about common government and GSE-backed loan programs, not advice and not a promise you'll qualify. Down payment, credit and income rules vary by lender, program and location, and can change. Confirm current numbers with a lender and the program's own site.";
