// Full-year federal Form 1040 estimate. Educational only: a CPA must confirm before filing.
// Figures are the IRS inflation adjustments (Rev. Proc. 2024-40 for 2025, 2025-32 for 2026) as
// amended by the One Big Beautiful Bill Act. Check them each fall when the IRS publishes new ones.

export type Status = "single" | "mfj";

type YearTable = {
  brackets: Record<Status, number[]>; // upper bound of the 10/12/22/24/32/35% brackets
  standard: Record<Status, number>;
  ssWageBase: number;
  saltCap: number; saltPhaseStart: number;
  ctc: number;
  qbiThreshold: Record<Status, number>;
  nonItemizerCharity: Record<Status, number>; // OBBBA cash-gift deduction for non-itemizers, 2026+
  charityFloorPct: number;                     // OBBBA 0.5% of AGI floor on itemized gifts, 2026+
};

const RATES = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];

export const TABLES: Record<number, YearTable> = {
  2025: {
    brackets: { single: [11925, 48475, 103350, 197300, 250525, 626350], mfj: [23850, 96950, 206700, 394600, 501050, 751600] },
    standard: { single: 15750, mfj: 31500 },
    ssWageBase: 176100, saltCap: 40000, saltPhaseStart: 500000, ctc: 2200,
    qbiThreshold: { single: 197300, mfj: 394600 },
    nonItemizerCharity: { single: 0, mfj: 0 }, charityFloorPct: 0,
  },
  2026: {
    brackets: { single: [12400, 50400, 105700, 201775, 256225, 640600], mfj: [24800, 100800, 211400, 403550, 512450, 768700] },
    standard: { single: 16100, mfj: 32200 },
    ssWageBase: 184500, saltCap: 40400, saltPhaseStart: 505000, ctc: 2200,
    qbiThreshold: { single: 201750, mfj: 403500 },
    nonItemizerCharity: { single: 1000, mfj: 2000 }, charityFloorPct: 0.005,
  },
};
export const tableFor = (year: number) => TABLES[year] ?? TABLES[Math.max(...Object.keys(TABLES).map(Number))];
export const hasExactTable = (year: number) => year in TABLES;

export function bracketTax(taxable: number, status: Status, year: number) {
  const tops = tableFor(year).brackets[status];
  let tax = 0, lower = 0, marginal = RATES[0];
  for (let i = 0; i < RATES.length; i++) {
    const upper = tops[i] ?? Infinity;
    if (taxable > lower) { tax += (Math.min(taxable, upper) - lower) * RATES[i]; marginal = RATES[i]; }
    lower = upper;
  }
  return { tax, marginal };
}

export type TaxInputs = {
  year: number;
  status: Status;
  w2Wages: number; w2Withheld: number; w2SsWages: number;
  interestDividends: number; otherIncome: number;
  schedC: { income: number; expenses: number };
  // Summed across properties. personal* = your own (non-rented) share, which can be itemized on Schedule A.
  schedE: { netRental: number; personalMortgageInterest: number; personalPropertyTax: number };
  suspendedLoss: number;
  preTaxAdjust: number;
  stateLocalTax: number; charity: number; medical: number; otherItemized: number;
  childrenUnder17: number;
  estimatedPaid: number;
  priorYearTax: number; priorYearAgi: number;
  today?: string; // YYYY-MM-DD, for the next quarterly payment
};

export function compute1040(i: TaxInputs) {
  const T = tableFor(i.year);
  const mfj = i.status === "mfj";

  // Schedule C and self-employment tax (Schedule SE).
  const schedCNet = i.schedC.income - i.schedC.expenses;
  const seEarnings = schedCNet > 0 ? schedCNet * 0.9235 : 0;
  const ssRoom = Math.max(T.ssWageBase - (i.w2SsWages || i.w2Wages), 0);
  const seTax = seEarnings >= 400 ? Math.min(seEarnings, ssRoom) * 0.124 + seEarnings * 0.029 : 0;
  const halfSe = seTax / 2;

  // Schedule E with the passive activity loss limit (Form 8582): up to $25,000 of rental loss
  // offsets other income for active participants, phased out between $100k and $150k of MAGI.
  const rentalBeforeCarry = i.schedE.netRental;
  const rentalWithCarry = rentalBeforeCarry - i.suspendedLoss;
  const magiNoRental = i.w2Wages + i.interestDividends + i.otherIncome + schedCNet - halfSe - i.preTaxAdjust;
  const lossAllowance = Math.max(0, 25000 - Math.max(0, magiNoRental - 100000) * 0.5);
  const rentalAllowed = rentalWithCarry >= 0 ? rentalWithCarry : -Math.min(-rentalWithCarry, lossAllowance);
  const suspendedOut = rentalWithCarry < 0 ? rentalAllowed - rentalWithCarry : 0; // loss not usable this year, carried forward

  const totalIncome = i.w2Wages + i.interestDividends + i.otherIncome + schedCNet + rentalAllowed;
  const adjustments = halfSe + i.preTaxAdjust;
  const agi = totalIncome - adjustments;

  // Deductions (Schedule A vs. standard).
  const saltCap = Math.max(10000, T.saltCap - Math.max(0, agi - T.saltPhaseStart) * 0.3);
  const salt = Math.min(i.stateLocalTax + i.schedE.personalPropertyTax, saltCap);
  const mortgageInterest = i.schedE.personalMortgageInterest;
  const medical = Math.max(0, i.medical - agi * 0.075);
  const charityItemized = Math.max(0, i.charity - Math.max(agi, 0) * T.charityFloorPct);
  const itemized = salt + mortgageInterest + medical + charityItemized + i.otherItemized;
  const standard = T.standard[i.status];
  const itemize = itemized > standard;
  const nonItemizerGift = itemize ? 0 : Math.min(i.charity, T.nonItemizerCharity[i.status]);
  const deduction = (itemize ? itemized : standard) + nonItemizerGift;

  // Qualified business income deduction (Schedule C only; simplified, below the income threshold).
  const preQbi = Math.max(0, agi - deduction);
  const qbi = schedCNet > 0 && preQbi <= T.qbiThreshold[i.status] ? Math.min(0.2 * (schedCNet - halfSe), 0.2 * preQbi) : 0;
  const taxable = Math.max(0, preQbi - qbi);

  const { tax: incomeTax, marginal } = bracketTax(taxable, i.status, i.year);
  const ctcPhase = Math.max(0, Math.ceil(Math.max(0, agi - (mfj ? 400000 : 200000)) / 1000) * 50);
  const ctc = Math.min(Math.max(0, i.childrenUnder17 * T.ctc - ctcPhase), incomeTax);
  const nii = Math.max(0, rentalAllowed) + i.interestDividends;
  const niit = Math.max(0, Math.min(nii, agi - (mfj ? 250000 : 200000))) * 0.038;
  const totalTax = Math.max(0, incomeTax - ctc) + seTax + niit;

  const payments = i.w2Withheld + i.estimatedPaid;
  const balance = totalTax - payments; // > 0 owed, < 0 refund

  return {
    schedCNet, seEarnings, seTax, halfSe,
    rentalBeforeCarry, rentalAllowed, lossAllowance, suspendedOut,
    totalIncome, adjustments, agi,
    salt, saltCap, mortgageInterest, medical, charityItemized, itemized, standard, itemize, nonItemizerGift, deduction,
    qbi, taxable, incomeTax, marginal, ctc, niit, totalTax,
    payments, balance,
    effectiveRate: totalIncome > 0 ? totalTax / totalIncome : 0,
    estimates: quarterly(i, totalTax),
  };
}

// Form 1040-ES: the four due dates, and how much is still needed to hit the safe harbor
// (90% of this year's tax, or 100%/110% of last year's, whichever is smaller).
function quarterly(i: TaxInputs, totalTax: number) {
  const y = i.year;
  const due = [`${y}-04-15`, `${y}-06-15`, `${y}-09-15`, `${y + 1}-01-15`];
  const priorPct = i.priorYearAgi > 150000 ? 1.1 : 1.0;
  const required = i.priorYearTax > 0 ? Math.min(totalTax * 0.9, i.priorYearTax * priorPct) : totalTax * 0.9;
  const shortfall = Math.max(0, required - i.w2Withheld - i.estimatedPaid);
  const today = i.today ?? new Date().toISOString().slice(0, 10);
  const remaining = due.filter(d => d >= today);
  const owedAtFiling = totalTax - i.w2Withheld - i.estimatedPaid;
  const needed = owedAtFiling >= 1000 && shortfall > 0; // under $1,000 owed: no underpayment penalty
  return {
    due, required, shortfall, needed,
    next: needed && remaining.length ? { date: remaining[0], amount: shortfall / remaining.length } : null,
    remainingDates: remaining,
  };
}

export type TaxResult = ReturnType<typeof compute1040>;
