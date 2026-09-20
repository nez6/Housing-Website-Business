// "Ready to buy": what it means, in numbers. Every assumption here is an estimate, shown to the user as one.
export const ASSUMPTIONS = {
  closingPct: 3,        // closing costs, % of price (same as the free planner)
  taxInsurancePct: 1.5, // property tax + homeowners insurance, % of price per year (rough national ballpark)
  reserveMonths: 3,     // months of housing cost to keep in cash after closing
  hysaApy: 4,           // typical high-yield savings APY
  regularApy: 0.5,      // typical regular savings APY
  minSavings: 5000,     // program prerequisite: at least this much saved
  targetSavings: 10000, // ...and aim for this much
};

export type HouseCosts = { down: number; closing: number; loan: number; pi: number; taxIns: number; monthly: number; reserves: number; cashNeeded: number };

export function houseCosts(price: number, downPct: number, ratePct: number): HouseCosts {
  const down = price * (downPct / 100);
  const closing = price * (ASSUMPTIONS.closingPct / 100);
  const loan = price - down;
  const r = ratePct / 100 / 12;
  const pi = loan <= 0 ? 0 : r === 0 ? loan / 360 : (loan * r) / (1 - (1 + r) ** -360);
  const taxIns = (price * (ASSUMPTIONS.taxInsurancePct / 100)) / 12;
  const monthly = pi + taxIns;
  const reserves = monthly * ASSUMPTIONS.reserveMonths;
  return { down, closing, loan, pi, taxIns, monthly, reserves, cashNeeded: down + closing + reserves };
}

// Months until `saved` grows to `target`, adding `monthly` each month at `apy`. Infinity if never (or over 50 years).
export function monthsToReach(target: number, saved: number, monthly: number, apy: number) {
  if (saved >= target) return 0;
  const g = (1 + apy / 100) ** (1 / 12) - 1;
  let bal = saved;
  for (let m = 1; m <= 600; m++) {
    bal = bal * (1 + g) + monthly;
    if (bal >= target) return m;
  }
  return Infinity;
}

// Debt-to-income, the way lenders look at it: monthly debts (with the new housing payment) over gross monthly income.
export const DTI_LIMITS = { housing: 28, total: 36 };
export function dti(housingMonthly: number, monthlyDebts: number, annualGross: number) {
  const gross = annualGross / 12;
  if (!(gross > 0)) return null;
  const housing = (housingMonthly / gross) * 100;
  const total = ((housingMonthly + monthlyDebts) / gross) * 100;
  return { housing, total, ok: housing <= DTI_LIMITS.housing && total <= DTI_LIMITS.total };
}

export type Prereq = { key: string; label: string; met: boolean; detail: string };

export function prerequisites(p: { hasHysa: boolean; has401k: boolean; currentSavings: number }): Prereq[] {
  const { minSavings, targetSavings } = ASSUMPTIONS;
  return [
    { key: "hysa", label: "Open a high-yield savings account", met: p.hasHysa, detail: "Your down payment should earn interest, not sit idle." },
    { key: "401k", label: "Start a 401(k)", met: p.has401k, detail: "Even a small contribution. If your employer matches, that's part of your pay." },
    {
      key: "savings", label: `Have $${minSavings.toLocaleString()}–$${targetSavings.toLocaleString()} in savings`, met: p.currentSavings >= minSavings,
      detail: p.currentSavings >= targetSavings ? "You're at the top of the range." : p.currentSavings >= minSavings ? `You have the minimum. Aim for $${targetSavings.toLocaleString()}.` : `You have $${Math.round(p.currentSavings).toLocaleString()}. Get to at least $${minSavings.toLocaleString()} first.`,
    },
  ];
}

// Meeting all three starts the buying track. Otherwise the Renter Playbook (house hack a rental) comes first.
export const startingTrack = (prereqs: Prereq[]) => (prereqs.every(p => p.met) ? "buy" : "renter") as "buy" | "renter";
