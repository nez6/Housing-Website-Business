// A rough, educational estimate of where a borrower's mortgage rate would likely land relative to
// today's average, and a green / yellow / red read on it. NOT a quote, a pre-approval or advice.
// Based on the general, published shape of loan-level price adjustments: better credit, more down,
// and lower debt-to-income get closer to the advertised average rate; the reverse pays more.
export type CreditBand = "740" | "700" | "660" | "620" | "unsure";
export const CREDIT_BANDS: [CreditBand, string][] = [
  ["740", "740 and up (excellent)"],
  ["700", "700–739 (good)"],
  ["660", "660–699 (fair)"],
  ["620", "620–659 (below average)"],
  ["unsure", "Under 620, or I don't know"],
];
const CREDIT_ADJ: Record<CreditBand, number> = { "740": 0, "700": 0.125, "660": 0.375, "620": 0.75, unsure: 1.25 };

export const DOWN_BANDS: [number, string][] = [[20, "20% or more"], [15, "15–19%"], [10, "10–14%"], [5, "5–9%"], [3.5, "3.5–4.9%"]];
const downAdj = (pct: number) => (pct >= 20 ? 0 : pct >= 15 ? 0.05 : pct >= 10 ? 0.125 : pct >= 5 ? 0.25 : 0.375);

export type Status = "green" | "yellow" | "red";

export type RateEstimate = {
  base: number; adjustment: number; low: number; high: number;
  dti: number | null; status: Status; reasons: string[];
};

export function estimateRate(input: { base: number; credit: CreditBand; downPct: number; monthlyDebts: number; grossMonthlyIncome: number }): RateEstimate {
  const creditAdj = CREDIT_ADJ[input.credit];
  const dAdj = downAdj(input.downPct);
  const dti = input.grossMonthlyIncome > 0 ? (input.monthlyDebts / input.grossMonthlyIncome) * 100 : null;
  const dtiAdj = dti == null ? 0 : dti <= 36 ? 0 : dti <= 43 ? 0.125 : dti <= 49 ? 0.375 : 0.75;
  const adjustment = creditAdj + dAdj + dtiAdj;

  const reasons: string[] = [];
  if (creditAdj > 0) reasons.push(input.credit === "unsure" ? "Check your credit score. Lenders price heavily on it, and score bands you don't know can hide a real cost." : "A higher credit score would likely lower your rate.");
  if (dAdj > 0) reasons.push("A bigger down payment (20%+ avoids most mortgage insurance) would likely lower your rate.");
  if (dtiAdj > 0) reasons.push(dti != null && dti > 49 ? "Your debt-to-income is high. Many lenders cap around 43–50%; paying down debt opens up options." : "A lower debt-to-income would likely lower your rate.");
  if (reasons.length === 0) reasons.push("Your inputs line up with the best available pricing tier.");

  const status: Status = dti != null && dti > 49 ? "red" : adjustment <= 0.15 ? "green" : adjustment <= 0.6 ? "yellow" : "red";
  const est = input.base + adjustment;
  return { base: input.base, adjustment, low: Math.max(est - 0.25, input.base), high: est + 0.25, dti, status, reasons };
}

export const STATUS_COPY: Record<Status, { label: string; detail: string }> = {
  green: { label: "Green: likely close to today's average rate", detail: "Lenders would likely offer you pricing near the top of the market. Still shop at least three lenders." },
  yellow: { label: "Yellow: likely somewhat above today's average rate", detail: "You can probably still qualify, at a bit of a premium. A few changes below could move you toward green." },
  red: { label: "Red: likely well above today's average rate, or not ready yet", detail: "Work on the items below before you shop lenders seriously. It will save you real money." },
};
