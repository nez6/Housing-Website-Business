import { DIMENSIONS, type DimensionKey } from "./wellness";

// The monthly budget, modeled on the planning sheet: Needs / Wants / Savings, each with lines that have an expected max.
export type Group = "needs" | "wants" | "savings";
export const GROUPS: { key: Group; label: string; blurb: string }[] = [
  { key: "needs", label: "Needs", blurb: "Things you have to pay: housing, utilities, food, getting around, minimum debt payments." },
  { key: "wants", label: "Wants", blurb: "What makes life yours: trips, shopping, subscriptions, eating out." },
  { key: "savings", label: "Savings", blurb: "Your future: emergency fund, retirement, and your home fund." },
];

// Lines that other tools feed, matched by name.
export const LINK = {
  homeUpkeep: "Home upkeep (Home Manager)",
  homeWants: "Furniture and home wants",
  homeFund: "Home fund (down payment)",
} as const;

export const PRESETS = [
  { key: "balanced", label: "Balanced", needs: 50, wants: 30, savings: 20, note: "The classic 50/30/20 rule." },
  { key: "homebuyer", label: "Home saver", needs: 50, wants: 15, savings: 35, note: "Trim wants to reach your down payment sooner." },
  { key: "hacker", label: "House hacker", needs: 40, wants: 10, savings: 50, note: "Roommate rent lowers your needs, so you can save half." },
] as const;

export type LineDef = { group: Group; parent: string; name: string; weight: number; period?: "monthly" | "annual" };

// Weights split each group's budget between its lines. Adjusted after building.
export const DEFAULT_LINES: LineDef[] = [
  { group: "needs", parent: "Housing", name: "Rent or mortgage", weight: 40 },
  { group: "needs", parent: "Housing", name: LINK.homeUpkeep, weight: 4 },
  { group: "needs", parent: "Utilities", name: "Gas (heat and cooking)", weight: 3 },
  { group: "needs", parent: "Utilities", name: "Sewer", weight: 1 },
  { group: "needs", parent: "Utilities", name: "Water", weight: 3 },
  { group: "needs", parent: "Utilities", name: "Electric", weight: 4 },
  { group: "needs", parent: "Utilities", name: "Trash and recycling", weight: 1 },
  { group: "needs", parent: "Utilities", name: "HOA", weight: 3 },
  { group: "needs", parent: "Groceries", name: "Health products", weight: 2 },
  { group: "needs", parent: "Groceries", name: "Fruits", weight: 2 },
  { group: "needs", parent: "Groceries", name: "Veggies", weight: 2 },
  { group: "needs", parent: "Groceries", name: "Proteins", weight: 3 },
  { group: "needs", parent: "Groceries", name: "Easy frozen meals", weight: 2 },
  { group: "needs", parent: "Transportation", name: "Bus and transit", weight: 2 },
  { group: "needs", parent: "Transportation", name: "Car gas", weight: 4 },
  { group: "needs", parent: "Debt minimum payments", name: "Student loans", weight: 4 },
  { group: "needs", parent: "Debt minimum payments", name: "Car payment", weight: 4 },
  { group: "needs", parent: "Debt minimum payments", name: "Credit card minimums", weight: 3 },
  { group: "needs", parent: "Debt minimum payments", name: "Other loans", weight: 2 },
  { group: "wants", parent: "Vacations (annual)", name: "Vacations", weight: 5, period: "annual" },
  { group: "wants", parent: "Shopping", name: "Clothes and shoes", weight: 2 },
  { group: "wants", parent: "Shopping", name: LINK.homeWants, weight: 2 },
  { group: "wants", parent: "Shopping", name: "Art supplies and hobbies", weight: 1 },
  { group: "wants", parent: "Subscriptions and fun", name: "Streaming services", weight: 1 },
  { group: "wants", parent: "Subscriptions and fun", name: "Gym membership", weight: 2 },
  { group: "wants", parent: "Subscriptions and fun", name: "Classes", weight: 1 },
  { group: "wants", parent: "Subscriptions and fun", name: "Movies and eating out", weight: 4 },
  { group: "savings", parent: "Safety net", name: "Emergency fund (high-yield savings)", weight: 20 },
  { group: "savings", parent: "Retirement", name: "401(k) employer match", weight: 12 },
  { group: "savings", parent: "Retirement", name: "Roth IRA", weight: 15 },
  { group: "savings", parent: "Health", name: "Health Savings Account (HSA)", weight: 8 },
  { group: "savings", parent: "Your home", name: LINK.homeFund, weight: 35 },
  { group: "savings", parent: "Long-term goals", name: "Long-term goals (wedding, second property)", weight: 10 },
];

// Extra "wants" lines from the goals the person picked in their plan, so the budget reflects what matters to them.
export function goalLines(primary: DimensionKey[], taken: Set<string>): LineDef[] {
  const out: LineDef[] = [];
  for (const d of DIMENSIONS) {
    if (!primary.includes(d.key) || d.key === "financial" || d.key === "environmental") continue; // already covered by the core lines
    for (const c of d.categories.slice(0, 2)) {
      if (taken.has(c.toLowerCase())) continue;
      taken.add(c.toLowerCase());
      out.push({ group: "wants", parent: `${d.label} goals`, name: c, weight: 2 });
    }
  }
  return out;
}

export type BuiltLine = { group: Group; parent: string; name: string; expected: number; period: "monthly" | "annual"; sort: number };

// Split take-home pay across the three groups, then across each group's lines by weight.
export function allocate(monthlyIncome: number, pct: Record<Group, number>, defs: LineDef[]): BuiltLine[] {
  const out: BuiltLine[] = [];
  let sort = 0;
  for (const g of GROUPS) {
    const lines = defs.filter(d => d.group === g.key);
    const total = lines.reduce((s, l) => s + l.weight, 0) || 1;
    const groupBudget = monthlyIncome * (pct[g.key] / 100);
    for (const l of lines) {
      const monthly = (groupBudget * l.weight) / total;
      const period = l.period ?? "monthly";
      const raw = period === "annual" ? monthly * 12 : monthly;
      out.push({ group: g.key, parent: l.parent, name: l.name, expected: Math.max(Math.round(raw / 5) * 5, 0), period, sort: sort++ });
    }
  }
  return out;
}

// Monthly equivalent of a line's expected amount (annual lines count one twelfth).
export const monthlyOf = (l: { expected: number; period: string }) => (l.period === "annual" ? l.expected / 12 : l.expected);

// Share of the monthly budget each group gets (0–1), from the built lines. Null until a budget is built.
export function groupShares(lines: { group: string; expected: number; period: string }[]): Record<Group, number> | null {
  const t = { needs: 0, wants: 0, savings: 0 } as Record<Group, number>;
  for (const l of lines) if (l.group in t && l.expected > 0) t[l.group as Group] += monthlyOf(l);
  const total = t.needs + t.wants + t.savings;
  return total > 0 ? { needs: t.needs / total, wants: t.wants / total, savings: t.savings / total } : null;
}

// The savings line a paycheck's savings transfer is logged to: the emergency fund first, since that's step one.
export const paycheckSavingsLine = (lines: { group: string; name: string }[]) =>
  lines.find(l => l.group === "savings" && /emergency|high-yield/i.test(l.name))?.name ??
  lines.find(l => l.group === "savings")?.name ??
  "High-yield savings";
