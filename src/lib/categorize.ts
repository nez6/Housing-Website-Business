import { db } from "./db";

// What a bank transaction is, and which ledger it lands in once confirmed.
export const KINDS = [
  { key: "expense", label: "Personal spending", ledger: "Budget Planner" },
  { key: "income", label: "Personal income (paycheck, refund, gift)", ledger: "Budget Planner" },
  { key: "savings", label: "Savings / investing transfer", ledger: "Budget Planner" },
  { key: "rent_income", label: "Rent received", ledger: "Rental business" },
  { key: "rental_expense", label: "Rental property expense", ledger: "Rental business" },
  { key: "biz_income", label: "Side business income (Schedule C)", ledger: "Tax estimate" },
  { key: "biz_expense", label: "Side business expense (Schedule C)", ledger: "Tax estimate" },
  { key: "tax_payment", label: "Federal tax payment (estimated / IRS)", ledger: "Tax estimate" },
  { key: "transfer", label: "Transfer between my accounts / card payment", ledger: "Ignored" },
  { key: "ignore", label: "Ignore", ledger: "Ignored" },
] as const;
export type Kind = (typeof KINDS)[number]["key"];
export const isKind = (k: unknown): k is Kind => KINDS.some(x => x.key === k);

// Schedule C expense lines (Part II), simplified.
export const SCHED_C = ["Advertising", "Car and truck", "Contract labor", "Insurance", "Legal and professional", "Office expense", "Rent or lease", "Repairs", "Supplies", "Taxes and licenses", "Travel", "Meals (50%)", "Utilities", "Software and subscriptions", "Other"] as const;

export type Fields = { kind: Kind; category?: string | null; schedE?: string | null; use?: string | null; propertyId?: string | null; deduction?: string | null };
type Txn = { id: string; userId: string; date: string; amount: number; name: string; merchant: string | null; plaidCategory: string | null };

const has = (s: string, ...words: string[]) => words.some(w => s.includes(w));

// Best guess from Plaid's category and the description. high = safe to post without review.
export function guess(t: Pick<Txn, "amount" | "name" | "merchant" | "plaidCategory">): Fields & { confidence: "high" | "low" } {
  const n = `${t.name} ${t.merchant ?? ""}`.toUpperCase();
  const pc = t.plaidCategory ?? "";
  const inflow = t.amount > 0;

  if (has(n, "IRS USATAXPYMT", "IRS TREAS 310 TAX", "EFTPS", "US TREASURY TAX") && !inflow) return { kind: "tax_payment", confidence: "high" };
  if (has(n, "IRS TREAS 310") && inflow) return { kind: "income", category: "Tax refund", confidence: "high" };
  if (pc.startsWith("LOAN_PAYMENTS_CREDIT_CARD") || has(n, "AUTOPAY PAYMENT", "PAYMENT THANK YOU", "CREDIT CARD PAYMENT", "CARDMEMBER SERV", "PAYMENT - THANK")) return { kind: "transfer", confidence: "high" };
  if (pc === "TRANSFER_IN_ACCOUNT_TRANSFER" || pc === "TRANSFER_OUT_ACCOUNT_TRANSFER" || has(n, "ONLINE TRANSFER", "INTERNAL TRANSFER")) return { kind: "transfer", confidence: "high" };
  if (pc === "INCOME_WAGES" || (inflow && has(n, "PAYROLL", "DIRECT DEP", "DIR DEP", "SALARY", "GUSTO", "ADP "))) return { kind: "income", category: "Paycheck", confidence: "high" };

  if (inflow) {
    if (pc === "INCOME_INTEREST_EARNED" || has(n, "INTEREST PAID", "INTEREST PAYMENT")) return { kind: "income", category: "Interest", confidence: "high" };
    if (pc === "INCOME_DIVIDENDS") return { kind: "income", category: "Dividends", confidence: "high" };
    if (has(n, "RENT", "ZELLE", "VENMO", "CASH APP", "APPLE CASH")) return { kind: "rent_income", confidence: "low" };
    return { kind: "income", category: "Other income", confidence: "low" };
  }
  if (pc.startsWith("TRANSFER_OUT_SAVINGS") || pc.startsWith("TRANSFER_OUT_INVESTMENT")) return { kind: "savings", category: "Emergency fund (high-yield savings)", confidence: "low" };
  if (pc === "LOAN_PAYMENTS_MORTGAGE_PAYMENT" || has(n, "MORTGAGE", "MTG PMT", "ROCKET MORTGAGE", "LOANCARE")) return { kind: "expense", category: "Rent or mortgage", confidence: "low" };
  if (pc === "LOAN_PAYMENTS_STUDENT_LOAN_PAYMENT" || has(n, "NAVIENT", "NELNET", "MOHELA", "DEPT EDUCATION")) return { kind: "expense", category: "Student loans", confidence: "low" };
  if (pc === "LOAN_PAYMENTS_CAR_PAYMENT") return { kind: "expense", category: "Car payment", confidence: "low" };
  if (pc === "RENT_AND_UTILITIES_RENT") return { kind: "expense", category: "Rent or mortgage", confidence: "low" };
  if (pc === "RENT_AND_UTILITIES_GAS_AND_ELECTRICITY" || has(n, "ELECTRIC", "PG&E", "CON ED", "DUKE ENERGY")) return { kind: "expense", category: "Electric", confidence: "low" };
  if (pc === "RENT_AND_UTILITIES_WATER") return { kind: "expense", category: "Water", confidence: "low" };
  if (pc === "RENT_AND_UTILITIES_SEWAGE_AND_WASTE_MANAGEMENT") return { kind: "expense", category: "Trash and recycling", confidence: "low" };
  if (pc.startsWith("RENT_AND_UTILITIES")) return { kind: "expense", category: "Internet and phone", confidence: "low" };
  if (pc === "FOOD_AND_DRINK_GROCERIES" || has(n, "TRADER JOE", "WHOLE FOODS", "SAFEWAY", "KROGER", "ALDI", "COSTCO", "PUBLIX", "WEGMANS")) return { kind: "expense", category: "Groceries", confidence: "low" };
  if (pc.startsWith("FOOD_AND_DRINK")) return { kind: "expense", category: "Movies and eating out", confidence: "low" };
  if (pc === "TRANSPORTATION_GAS" || has(n, "SHELL", "CHEVRON", "EXXON", "MOBIL", "ARCO")) return { kind: "expense", category: "Car gas", confidence: "low" };
  if (pc.startsWith("TRANSPORTATION")) return { kind: "expense", category: "Bus and transit", confidence: "low" };
  if (pc.startsWith("TRAVEL")) return { kind: "expense", category: "Vacations", confidence: "low" };
  if (pc.startsWith("HOME_IMPROVEMENT") || has(n, "HOME DEPOT", "LOWES", "LOWE'S", "ACE HARDWARE")) return { kind: "rental_expense", schedE: "repairs", use: "shared", confidence: "low" };
  if (pc === "GENERAL_SERVICES_INSURANCE") return { kind: "expense", category: "Insurance", confidence: "low" };
  if (pc.startsWith("MEDICAL")) return { kind: "expense", category: "Medical", deduction: "medical", confidence: "low" };
  if (pc === "GOVERNMENT_AND_NON_PROFIT_DONATIONS") return { kind: "expense", category: "Giving", deduction: "charity", confidence: "low" };
  if (pc.startsWith("ENTERTAINMENT_TV_AND_MOVIES") || has(n, "NETFLIX", "SPOTIFY", "HULU", "DISNEY+")) return { kind: "expense", category: "Streaming services", confidence: "low" };
  if (pc.startsWith("PERSONAL_CARE_GYMS")) return { kind: "expense", category: "Gym membership", confidence: "low" };
  if (pc.startsWith("GENERAL_MERCHANDISE_CLOTHING")) return { kind: "expense", category: "Clothes and shoes", confidence: "low" };
  if (pc.startsWith("BANK_FEES")) return { kind: "expense", category: "Bank fees", confidence: "low" };
  return { kind: "expense", category: "Other spending", confidence: "low" };
}

// Remove whatever ledger row a transaction was posted to.
export async function unpost(txnId: string) {
  await Promise.all([
    db.budgetItem.deleteMany({ where: { bankTxnId: txnId } }),
    db.expense.deleteMany({ where: { bankTxnId: txnId } }),
    db.rentIncome.deleteMany({ where: { bankTxnId: txnId } }),
  ]);
}

// Save the categorization and write the matching ledger row (Budget Planner or rental business).
// Returns false when the fields can't be posted (e.g. a rental item without a property).
export async function applyFields(txnId: string, userId: string, f: Fields, ruleId: string | null = null) {
  const t = await db.bankTransaction.findFirst({ where: { id: txnId, userId } });
  if (!t) return false;
  const needsProperty = f.kind === "rent_income" || f.kind === "rental_expense";
  if (needsProperty) {
    const prop = f.propertyId ? await db.property.findFirst({ where: { id: f.propertyId, userId } }) : null;
    if (!prop) return false;
  }
  await unpost(t.id);
  const amount = Math.abs(t.amount);
  const label = t.merchant || t.name;
  const category = f.category?.trim() || null;

  if (f.kind === "income" || f.kind === "expense" || f.kind === "savings") {
    await db.budgetItem.create({ data: { userId, date: t.date, amount, type: f.kind, category: category || (f.kind === "income" ? "Other income" : "Other spending"), description: label, bankTxnId: t.id } });
  } else if (f.kind === "rent_income") {
    await db.rentIncome.create({ data: { userId, propertyId: f.propertyId!, date: t.date, amount, note: `Bank: ${label}`, bankTxnId: t.id } });
  } else if (f.kind === "rental_expense") {
    await db.expense.create({ data: { userId, propertyId: f.propertyId!, date: t.date, vendor: label, amount, category: f.schedE || "other", use: f.use || "shared", note: "Imported from bank", bankTxnId: t.id } });
  }
  await db.bankTransaction.update({
    where: { id: t.id },
    data: { kind: f.kind, category, schedE: f.kind === "rental_expense" ? f.schedE || "other" : null, use: f.kind === "rental_expense" ? f.use || "shared" : null, propertyId: needsProperty ? f.propertyId : null, deduction: f.deduction || null, ruleId, suggested: null },
  });
  return true;
}

export async function clearFields(txnId: string, userId: string) {
  const t = await db.bankTransaction.findFirst({ where: { id: txnId, userId } });
  if (!t) return;
  await unpost(t.id);
  await db.bankTransaction.update({ where: { id: t.id }, data: { kind: null, category: null, schedE: null, use: null, propertyId: null, deduction: null, ruleId: null } });
}

// Run after every sync/import. Rules first, then high-confidence guesses; everything else
// gets a saved suggestion and waits in the review queue.
export async function autoCategorize(userId: string) {
  const [rules, pending, properties] = await Promise.all([
    db.categoryRule.findMany({ where: { userId }, orderBy: { match: "desc" } }),
    db.bankTransaction.findMany({ where: { userId, kind: null } }),
    db.property.findMany({ where: { userId }, select: { id: true } }),
  ]);
  // Longest match wins, so "HOME DEPOT #123" beats "HOME".
  rules.sort((a, b) => b.match.length - a.match.length);
  const onlyProperty = properties.length === 1 ? properties[0].id : null;
  let posted = 0;
  for (const t of pending) {
    const text = `${t.name} ${t.merchant ?? ""}`.toLowerCase();
    const rule = rules.find(r => text.includes(r.match.toLowerCase()));
    if (rule && isKind(rule.kind)) {
      if (await applyFields(t.id, userId, { ...rule, kind: rule.kind }, rule.id)) { posted++; continue; }
    }
    const g = guess(t);
    if (g.confidence === "high" && (await applyFields(t.id, userId, g))) { posted++; continue; }
    const { confidence: _c, ...s } = g;
    await db.bankTransaction.update({ where: { id: t.id }, data: { suggested: JSON.stringify({ ...s, propertyId: s.kind === "rent_income" || s.kind === "rental_expense" ? onlyProperty : null }) } });
  }
  return posted;
}

export function parseSuggested(s: string | null): Fields | null {
  if (!s) return null;
  try {
    const v = JSON.parse(s);
    return isKind(v.kind) ? v : null;
  } catch {
    return null;
  }
}
