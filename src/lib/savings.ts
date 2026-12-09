import { ASSUMPTIONS } from "./readiness";

export type Account = {
  id: string; bank: string; account: string | null; apy: number; minDeposit: number; minBalanceForApy: number;
  monthlyFee: number; insured: string; url: string; checkedOn: string; notes: string | null;
};

// What the person cares about. Defaults come from their plan, so the search runs with no setup.
export type Criteria = { amount: number; insured: boolean; noFee: boolean; fitsBalance: boolean };

export function defaultCriteria(currentSavings: number): Criteria {
  return { amount: Math.max(Math.round(currentSavings), 0), insured: true, noFee: true, fitsBalance: true };
}

// Interest over one year on a balance at an APY (APY already includes compounding).
export const yearlyInterest = (balance: number, apy: number) => balance * (apy / 100);
export const regularApy = ASSUMPTIONS.regularApy;

// Splits accounts into matches (best APY first) and misses with the reason each one was left out.
export function rank(accounts: Account[], c: Criteria) {
  const matches: Account[] = [];
  const misses: { a: Account; why: string }[] = [];
  for (const a of accounts) {
    const why =
      c.insured && a.insured === "none" ? "Not FDIC or NCUA insured" :
      c.noFee && a.monthlyFee > 0 ? `Charges a $${a.monthlyFee}/month fee` :
      c.fitsBalance && a.minDeposit > c.amount ? `Needs $${a.minDeposit.toLocaleString()} to open` :
      c.fitsBalance && a.minBalanceForApy > c.amount ? `Pays its top rate only above $${a.minBalanceForApy.toLocaleString()}` :
      null;
    if (why) misses.push({ a, why }); else matches.push(a);
  }
  // Ties on APY: no fee, then lower minimums.
  matches.sort((x, y) => y.apy - x.apy || x.monthlyFee - y.monthlyFee || x.minDeposit - y.minDeposit);
  return { matches, misses };
}

// Rates older than this are flagged for the admin to re-check, and shown with a warning to customers.
export const STALE_DAYS = 30;
export const isStale = (checkedOn: string) => Date.now() - new Date(checkedOn).getTime() > STALE_DAYS * 86_400_000;
