import { db } from "./db";
import { computeTax } from "./tax";
import { compute1040, tableFor, type Status, type TaxInputs } from "./tax1040";
import { GROUPS } from "./budget-builder";
import { CATEGORIES } from "./tax";

const sum = (xs: { amount: number }[]) => xs.reduce((s, x) => s + Math.abs(x.amount), 0);
const inPeriod = (date: string, prefix: string) => date.startsWith(prefix);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
const today = () => new Date().toISOString().slice(0, 10);

// ---------- Net worth ----------
export async function netWorth(userId: string) {
  const accounts = await db.bankAccount.findMany({ where: { userId, hidden: false }, include: { connection: true }, orderBy: { name: "asc" } });
  const debt = (t: string) => t === "credit" || t === "loan";
  const assets = accounts.filter(a => !debt(a.type)).reduce((s, a) => s + (a.currentBalance ?? 0), 0);
  const liabilities = accounts.filter(a => debt(a.type)).reduce((s, a) => s + Math.abs(a.currentBalance ?? 0), 0);
  const cash = accounts.filter(a => a.type === "depository").reduce((s, a) => s + (a.availableBalance ?? a.currentBalance ?? 0), 0);
  const cardDebt = accounts.filter(a => a.type === "credit").reduce((s, a) => s + Math.abs(a.currentBalance ?? 0), 0);
  return { accounts, assets, liabilities, net: assets - liabilities, cash, cardDebt };
}

// ---------- Life P&L ----------
export type PnlLine = { label: string; amount: number; href?: string; children?: { label: string; amount: number }[] };

export async function lifePnl(userId: string, prefix: string) {
  const [items, lines, rent, expenses, bank] = await Promise.all([
    db.budgetItem.findMany({ where: { userId, date: { startsWith: prefix } } }),
    db.budgetLine.findMany({ where: { userId } }),
    db.rentIncome.findMany({ where: { userId, date: { startsWith: prefix } } }),
    db.expense.findMany({ where: { userId, date: { startsWith: prefix } } }),
    db.bankTransaction.findMany({ where: { userId, date: { startsWith: prefix }, kind: { in: ["biz_income", "biz_expense", "tax_payment"] } } }),
  ]);
  const byCat = (list: { category: string; amount: number }[]) => {
    const m = new Map<string, number>();
    for (const x of list) m.set(x.category, (m.get(x.category) ?? 0) + x.amount);
    return [...m.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount);
  };
  const lineOf = new Map(lines.map(l => [l.name.toLowerCase(), l]));

  const incomeRows = byCat(items.filter(i => i.type === "income"));
  const rentTotal = sum(rent);
  const bizIn = sum(bank.filter(b => b.kind === "biz_income"));
  const income: PnlLine[] = [
    ...incomeRows.map(r => ({ label: r.label === "Paycheck" ? "Paychecks (take-home)" : r.label, amount: r.amount, href: "/app/budget" })),
    ...(rentTotal ? [{ label: "Rent received", amount: rentTotal, href: "/app/business" }] : []),
    ...(bizIn ? [{ label: "Side business income", amount: bizIn, href: "/app/money/tax" }] : []),
  ];

  // Personal spending grouped Needs / Wants / Other by the user's budget lines.
  const spend = items.filter(i => i.type === "expense");
  const groups = new Map<string, Map<string, number>>();
  for (const s of spend) {
    const l = lineOf.get(s.category.toLowerCase());
    const g = l ? (GROUPS.find(x => x.key === l.group)?.label ?? "Other") : "Other spending";
    const parent = l?.parent || s.category;
    const m = groups.get(g) ?? new Map();
    m.set(parent, (m.get(parent) ?? 0) + s.amount);
    groups.set(g, m);
  }
  const expensesOut: PnlLine[] = ["Needs", "Wants", "Other spending"].filter(g => groups.has(g)).map(g => {
    const children = [...groups.get(g)!.entries()].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount);
    return { label: g, amount: children.reduce((s, c) => s + c.amount, 0), children, href: "/app/budget" };
  });
  const opEx = expenses.filter(e => e.category !== "capital");
  if (opEx.length) {
    const children = byCat(opEx.map(e => ({ category: CATEGORIES.find(c => c.key === e.category)?.label ?? e.category, amount: e.amount })));
    expensesOut.push({ label: "Home & rental property", amount: sum(opEx), children, href: "/app/business" });
  }
  const bizOut = sum(bank.filter(b => b.kind === "biz_expense"));
  if (bizOut) expensesOut.push({ label: "Side business expenses", amount: bizOut, href: "/app/money/tax" });
  const taxPaid = sum(bank.filter(b => b.kind === "tax_payment"));
  if (taxPaid) expensesOut.push({ label: "Federal tax payments", amount: taxPaid, href: "/app/money/tax" });

  const totalIncome = income.reduce((s, x) => s + x.amount, 0);
  const totalExpenses = expensesOut.reduce((s, x) => s + x.amount, 0);
  const net = totalIncome - totalExpenses;
  const savings = byCat(items.filter(i => i.type === "savings"));
  const capital = sum(expenses.filter(e => e.category === "capital"));
  const savedTotal = savings.reduce((s, x) => s + x.amount, 0);
  return {
    income, expenses: expensesOut, totalIncome, totalExpenses, net,
    savings, capital, savedTotal,
    savingsRate: totalIncome > 0 ? net / totalIncome : 0,
    leftInChecking: net - savedTotal - capital,
  };
}

// Income / spending per month for the trend chart.
export async function monthlyTrend(userId: string, year: number) {
  const out = [];
  for (let m = 1; m <= 12; m++) {
    const prefix = `${year}-${String(m).padStart(2, "0")}`;
    if (prefix > today().slice(0, 7)) break;
    const p = await lifePnl(userId, prefix);
    out.push({ month: prefix, income: Math.round(p.totalIncome), spending: Math.round(p.totalExpenses), net: Math.round(p.net) });
  }
  return out;
}

// ---------- Tax inputs ----------
export async function taxProfile(userId: string, year: number) {
  const p = await db.taxProfile.findUnique({ where: { userId_year: { userId, year } } });
  if (p) return { profile: p, saved: true };
  const bp = await db.budgetProfile.findUnique({ where: { userId } });
  return {
    saved: false,
    profile: {
      year, filingStatus: "single", w2Wages: bp?.annualGross ?? 0, w2Withheld: 0, w2SsWages: 0, preTaxAdjust: 0, childrenUnder17: 0,
      stateLocalTax: 0, otherItemized: 0, otherIncome: 0, extraEstimated: 0, priorYearTax: 0, priorYearAgi: 0, suspendedLoss: 0,
    },
  };
}

// Year-to-date bank data scaled to a full year, when the year isn't over yet.
async function projectionFactor(userId: string, year: number) {
  const t = today();
  if (String(year) !== t.slice(0, 4)) return { factor: 1, from: null as string | null };
  const first = await db.bankTransaction.findFirst({ where: { userId, date: { startsWith: String(year) } }, orderBy: { date: "asc" }, select: { date: true } });
  const from = first?.date ?? `${year}-01-01`;
  const covered = Math.max(daysBetween(from, t), 14);
  const daysInYear = year % 4 === 0 ? 366 : 365;
  return { factor: Math.min(daysInYear / covered, 12), from };
}

export async function loadTax(userId: string, year: number, project: boolean) {
  const { profile, saved } = await taxProfile(userId, year);
  const status: Status = profile.filingStatus === "mfj" ? "mfj" : "single";
  const proj = project ? await projectionFactor(userId, year) : { factor: 1, from: null };
  const f = proj.factor;
  const y = String(year);

  const [properties, bank, items, nextJan] = await Promise.all([
    db.property.findMany({ where: { userId }, include: { expenses: true, incomes: true } }),
    db.bankTransaction.findMany({ where: { userId, date: { startsWith: y } } }),
    db.budgetItem.findMany({ where: { userId, type: "income", date: { startsWith: y }, category: { in: ["Interest", "Dividends"] } } }),
    db.bankTransaction.findMany({ where: { userId, kind: "tax_payment", date: { startsWith: `${year + 1}-01` } } }),
  ]);

  // Schedule E per property; projection scales this year's operating rows, not capital improvements.
  let netRental = 0, personalMortgageInterest = 0, personalPropertyTax = 0;
  const perProperty = properties.map(p => {
    const exps = p.expenses.map(e => e.date.startsWith(y) && e.category !== "capital" ? { ...e, amount: e.amount * f } : e);
    const incs = p.incomes.map(i => i.date.startsWith(y) ? { ...i, amount: i.amount * f } : i);
    const t = computeTax(p, exps, incs, year, { standard: 0, otherItemized: 0 });
    netRental += t.netRental;
    personalMortgageInterest += t.lines.find(l => l.key === "mortgage_interest")?.personal ?? 0;
    personalPropertyTax += t.lines.find(l => l.key === "taxes")?.personal ?? 0;
    return { id: p.id, name: p.name, t };
  });

  const k = (kind: string) => bank.filter(b => b.kind === kind);
  const bizExpenses = k("biz_expense").reduce((s, b) => s + Math.abs(b.amount) * (b.category === "Meals (50%)" ? 0.5 : 1), 0);
  // IRS payments made in January count toward the prior year's Q4 estimate.
  const taxPaid = sum(k("tax_payment").filter(b => b.date.slice(5, 7) !== "01")) + sum(nextJan);
  const deduct = (d: string) => sum(bank.filter(b => b.deduction === d));

  const inputs: TaxInputs = {
    year, status,
    w2Wages: profile.w2Wages, w2Withheld: profile.w2Withheld, w2SsWages: profile.w2SsWages,
    interestDividends: sum(items) * f, otherIncome: profile.otherIncome,
    schedC: { income: sum(k("biz_income")) * f, expenses: bizExpenses * f },
    schedE: { netRental, personalMortgageInterest, personalPropertyTax },
    suspendedLoss: profile.suspendedLoss,
    preTaxAdjust: profile.preTaxAdjust,
    stateLocalTax: profile.stateLocalTax, charity: deduct("charity") * f, medical: deduct("medical") * f, otherItemized: profile.otherItemized,
    childrenUnder17: profile.childrenUnder17,
    estimatedPaid: taxPaid + profile.extraEstimated,
    priorYearTax: profile.priorYearTax, priorYearAgi: profile.priorYearAgi,
  };
  return { profile, saved, inputs, result: compute1040(inputs), perProperty, projection: proj, table: tableFor(year) };
}

// ---------- Next steps ----------
export type Step = { level: "urgent" | "soon" | "idea"; title: string; detail: string; href?: string };
const usd = (n: number) => `$${Math.round(n).toLocaleString()}`;

export async function nextSteps(userId: string): Promise<Step[]> {
  const year = new Date().getFullYear();
  const steps: Step[] = [];
  const [conns, toReview, nw, tax, properties, bankExpenses, recent] = await Promise.all([
    db.bankConnection.findMany({ where: { userId } }),
    db.bankTransaction.count({ where: { userId, kind: null } }),
    netWorth(userId),
    loadTax(userId, year, true),
    db.property.findMany({ where: { userId } }),
    db.expense.findMany({ where: { userId, bankTxnId: { not: null }, receiptPath: null, date: { startsWith: String(year) } }, select: { category: true } }),
    lifePnl(userId, String(year)),
  ]);
  const r = tax.result;

  if (!conns.length) steps.push({ level: "urgent", title: "Connect your bank accounts", detail: "Link checking, savings and cards with Plaid, or upload a CSV statement. Everything below gets more accurate.", href: "/app/money#accounts" });
  for (const c of conns.filter(c => c.status !== "ok")) steps.push({ level: "urgent", title: `Reconnect ${c.institution}`, detail: c.error ?? "The bank connection needs attention.", href: "/app/money#accounts" });
  if (toReview) steps.push({ level: "urgent", title: `Review ${toReview} transaction${toReview === 1 ? "" : "s"}`, detail: "Uncategorized transactions are left out of your P&L and taxes until you confirm them.", href: "/app/money/transactions" });

  if (r.estimates.next) steps.push({ level: "urgent", title: `Pay about ${usd(r.estimates.next.amount)} in federal estimated tax by ${r.estimates.next.date}`, detail: `Projected tax ${usd(r.totalTax)} vs. ${usd(r.payments)} withheld/paid. Pay at irs.gov/payments (Direct Pay, "Estimated tax", 1040-ES ${year}).`, href: "/app/money/tax" });
  else if (r.balance < -2000) steps.push({ level: "idea", title: `You're on track for a ~${usd(-r.balance)} refund`, detail: "That's an interest-free loan to the IRS. A new W-4 with less withholding puts it in your paycheck instead.", href: "/app/money/tax" });
  if (!tax.saved && recent.income.some(i => i.label.startsWith("Paychecks"))) steps.push({ level: "soon", title: "Add your W-2 numbers", detail: "Bank deposits are take-home pay. Enter gross wages and federal withholding from your latest pay stub so the tax estimate is real.", href: "/app/money/tax" });

  const months = Math.max(new Date().getMonth() + 1, 1);
  const monthlySpend = recent.totalExpenses / months;
  if (conns.length && monthlySpend > 0) {
    const cover = nw.cash / monthlySpend;
    if (cover < 3) steps.push({ level: "soon", title: `Build your emergency fund to ${usd(monthlySpend * 3)}`, detail: `Cash covers ${cover.toFixed(1)} months of spending. Aim for 3 to 6 months (more as a landlord: vacancies and repairs).`, href: "/app/budget" });
  }
  if (nw.cardDebt > 0) steps.push({ level: "soon", title: `Pay off ${usd(nw.cardDebt)} of credit card balance`, detail: "Card interest (20%+) beats any investment return. Pay it before extra investing or down-payment saving.", href: "/app/money#accounts" });
  if (recent.totalIncome > 0 && recent.savingsRate < 0.2) {
    const wants = recent.expenses.find(e => e.label === "Wants")?.children?.slice(0, 2).map(c => c.label).join(" and ");
    steps.push({ level: "soon", title: `Raise your savings rate from ${(recent.savingsRate * 100).toFixed(0)}% to 20%`, detail: `That's ${usd((0.2 - recent.savingsRate) * recent.totalIncome / months)} more a month.${wants ? ` Biggest wants: ${wants}.` : ""}`, href: "/app/budget" });
  }

  for (const p of properties.filter(p => !p.inServiceDate)) steps.push({ level: "soon", title: `Set the in-service date for ${p.name}`, detail: "Without it, depreciation (often your biggest rental deduction) is $0.", href: `/app/business?p=${p.id}` });
  if (bankExpenses.length) steps.push({ level: "soon", title: `Attach receipts to ${bankExpenses.length} rental expense${bankExpenses.length === 1 ? "" : "s"}`, detail: "Bank lines prove you paid; a receipt proves what it was for. Keep both for an audit.", href: "/app/business" });
  if (bankExpenses.some(e => e.category === "mortgage_interest")) steps.push({ level: "idea", title: "Split mortgage payments into interest vs. principal", detail: "Only interest (and escrowed tax/insurance) is deductible. Use your Form 1098 and move principal to a 'transfer'.", href: "/app/money/transactions?kind=rental_expense" });
  if (r.suspendedOut > 0) steps.push({ level: "idea", title: `${usd(r.suspendedOut)} of rental loss carries forward`, detail: "Your income is above the passive-loss limit. The loss isn't lost: it offsets future rental profit or the gain when you sell. Record it next year.", href: "/app/money/tax" });
  if (r.marginal >= 0.22 && tax.profile.preTaxAdjust === 0) steps.push({ level: "idea", title: "Lower your taxes with pre-tax savings", detail: `At a ${(r.marginal * 100).toFixed(0)}% bracket, every $1,000 into a traditional 401(k), IRA or HSA saves about ${usd(r.marginal * 1000)} in federal tax.`, href: "/app/money/tax" });
  if (Math.abs(r.itemized - r.standard) < 3000 && r.itemized > 0) steps.push({ level: "idea", title: "You're close to itemizing", detail: `Itemized ${usd(r.itemized)} vs. standard ${usd(r.standard)}. Bunching two years of donations into one can push you over.`, href: "/app/money/tax" });

  const order = { urgent: 0, soon: 1, idea: 2 };
  return steps.sort((a, b) => order[a.level] - order[b.level]);
}
