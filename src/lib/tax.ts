// House-hacking tax math. Educational estimate only; a CPA must confirm everything.

// Schedule E, Part I expense lines.
export const CATEGORIES = [
  { key: "advertising", label: "Advertising", line: "5" },
  { key: "auto", label: "Auto and travel", line: "6" },
  { key: "cleaning", label: "Cleaning and maintenance", line: "7" },
  { key: "commissions", label: "Commissions", line: "8" },
  { key: "insurance", label: "Insurance", line: "9" },
  { key: "legal", label: "Legal and professional fees", line: "10" },
  { key: "management", label: "Management fees", line: "11" },
  { key: "mortgage_interest", label: "Mortgage interest", line: "12" },
  { key: "other_interest", label: "Other interest", line: "13" },
  { key: "repairs", label: "Repairs", line: "14" },
  { key: "supplies", label: "Supplies", line: "15" },
  { key: "taxes", label: "Property taxes", line: "16" },
  { key: "utilities", label: "Utilities", line: "17" },
  { key: "other", label: "Other", line: "19" },
  { key: "capital", label: "Capital improvement (depreciated, not expensed)", line: "18" },
] as const;

export const USES = [
  { key: "rental", label: "Rental only (100%)" },
  { key: "shared", label: "Shared (split by rental %)" },
  { key: "personal", label: "Personal (not deductible)" },
] as const;

export type Prop = { purchasePrice: number; closingCosts: number; landPct: number; rentalPct: number; inServiceDate: string | null };
export type Exp = { date: string; amount: number; category: string; use: string };
export type Inc = { date: string; amount: number };

const yearOf = (d: string) => Number(d.slice(0, 4));
const clampPct = (n: number) => Math.min(Math.max(n, 0), 100);

// Fraction of the year an asset is depreciated, using the mid-month convention in its first year.
function fraction(placed: string, year: number) {
  const y = yearOf(placed), m = Number(placed.slice(5, 7));
  if (year < y) return 0;
  return year === y ? (12 - m + 0.5) / 12 : 1;
}

// Standard deduction estimates. Editable in the UI: confirm against current IRS figures.
export const STANDARD_DEDUCTION: Record<string, Record<"single" | "mfj", number>> = {
  "2025": { single: 15750, mfj: 31500 },
  "2026": { single: 16100, mfj: 32200 },
};
export const defaultStandard = (year: number, status: "single" | "mfj") => (STANDARD_DEDUCTION[String(year)] ?? STANDARD_DEDUCTION["2025"])[status];

export function computeTax(prop: Prop, expenses: Exp[], incomes: Inc[], year: number, opts: { standard: number; otherItemized: number }) {
  const rp = clampPct(prop.rentalPct) / 100;
  const yr = expenses.filter(e => yearOf(e.date) === year);
  const rentIncome = incomes.filter(i => yearOf(i.date) === year).reduce((s, i) => s + i.amount, 0);

  // Per Schedule E line: direct (100% rental), allocated (rental share of shared costs), personal remainder.
  const lines = CATEGORIES.filter(c => c.key !== "capital").map(c => {
    const list = yr.filter(e => e.category === c.key);
    const sum = (use: string) => list.filter(e => e.use === use).reduce((s, e) => s + e.amount, 0);
    const direct = sum("rental");
    const sharedTotal = sum("shared");
    const allocated = sharedTotal * rp;
    const personal = sharedTotal * (1 - rp) + sum("personal");
    return { ...c, direct, allocated, personal, deductible: direct + allocated };
  });

  // Depreciation: property building basis plus capital improvements, 27.5-year residential schedule.
  const buildingBasis = (prop.purchasePrice + prop.closingCosts) * (1 - clampPct(prop.landPct) / 100) * rp;
  let depreciation = prop.inServiceDate ? (buildingBasis / 27.5) * fraction(prop.inServiceDate, year) : 0;
  const improvements = expenses.filter(e => e.category === "capital" && e.use !== "personal" && yearOf(e.date) <= year);
  for (const e of improvements) {
    const basis = e.amount * (e.use === "shared" ? rp : 1);
    depreciation += (basis / 27.5) * fraction(e.date, year);
  }

  const directOnly = lines.reduce((s, l) => s + l.direct, 0);
  const allocatedTotal = lines.reduce((s, l) => s + l.allocated, 0);
  const deductibleExpenses = directOnly + allocatedTotal;
  const totalDeductions = deductibleExpenses + depreciation;
  const netRental = rentIncome - totalDeductions;

  // Personal share of mortgage interest and property tax may be itemized on Schedule A instead.
  const scheduleA = lines.filter(l => l.key === "mortgage_interest" || l.key === "taxes").reduce((s, l) => s + l.personal, 0);
  const itemized = scheduleA + opts.otherItemized;
  const betterToItemize = itemized > opts.standard;

  const capitalSpent = yr.filter(e => e.category === "capital").reduce((s, e) => s + e.amount, 0);
  const operatingSpent = yr.filter(e => e.category !== "capital").reduce((s, e) => s + e.amount, 0);

  return {
    rentIncome, lines, depreciation, directOnly, allocatedTotal, deductibleExpenses, totalDeductions, netRental,
    scheduleA, itemized, standard: opts.standard, betterToItemize, capitalSpent, operatingSpent,
    buildingBasis, rentalPct: prop.rentalPct,
  };
}
