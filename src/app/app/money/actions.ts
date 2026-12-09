"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireMoney } from "@/lib/entitlements";
import { importCsv } from "@/lib/bank-import";
import { applyFields, autoCategorize, clearFields, isKind, parseSuggested, type Fields } from "@/lib/categorize";
import { removeConnection, syncConnection } from "@/lib/plaid";
import { CATEGORIES, USES } from "@/lib/tax";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) ? n : 0; };
const MAX_CSV = 4 * 1024 * 1024; // must stay under serverActions.bodySizeLimit in next.config.ts
const ACCOUNT_TYPES = ["depository", "credit", "loan", "investment"];
const refresh = () => { revalidatePath("/app/money", "layout"); revalidatePath("/app/budget"); revalidatePath("/app/business", "layout"); };

export async function uploadCsv(formData: FormData) {
  const user = await requireMoney();
  const file = formData.get("file");
  const name = str(formData, "account").slice(0, 80);
  const type = ACCOUNT_TYPES.includes(str(formData, "type")) ? str(formData, "type") : "depository";
  if (!(file instanceof File) || !file.size || !name) redirect("/app/money?msg=" + encodeURIComponent("Pick a CSV file and name the account."));
  if (file.size > MAX_CSV) redirect("/app/money?msg=" + encodeURIComponent("CSV is over 4 MB. Split it by year."));
  if (!/\.csv$/i.test(file.name) && !file.type.includes("csv") && file.type !== "text/plain") redirect("/app/money?msg=" + encodeURIComponent("That isn't a .csv file."));
  const r = await importCsv(user.id, name, type, await file.text(), str(formData, "sign") === "flip");
  refresh();
  redirect("/app/money?msg=" + encodeURIComponent(r.error ?? `Imported ${r.imported} transactions${r.duplicates ? `, skipped ${r.duplicates} already imported` : ""}${r.skipped ? `, ${r.skipped} unreadable rows` : ""}.`));
}

export async function syncNow(formData: FormData) {
  const user = await requireMoney();
  const id = str(formData, "id");
  const conns = await db.bankConnection.findMany({ where: { userId: user.id, provider: "plaid", ...(id ? { id } : {}) } });
  for (const c of conns) await syncConnection(c.id);
  refresh();
}

export async function disconnect(formData: FormData) {
  const user = await requireMoney();
  await removeConnection(user.id, str(formData, "id"));
  refresh();
}

export async function setBalance(formData: FormData) {
  const user = await requireMoney();
  await db.bankAccount.updateMany({ where: { id: str(formData, "id"), userId: user.id }, data: { currentBalance: num(formData, "balance") } });
  refresh();
}

export async function toggleHidden(formData: FormData) {
  const user = await requireMoney();
  const a = await db.bankAccount.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (a) await db.bankAccount.update({ where: { id: a.id }, data: { hidden: !a.hidden } });
  refresh();
}

// Validate a categorization coming from the browser before it touches any ledger.
async function readFields(userId: string, f: FormData): Promise<Fields | null> {
  const kind = str(f, "kind");
  if (!isKind(kind)) return null;
  const schedE = str(f, "schedE");
  const use = str(f, "use");
  const propertyId = str(f, "propertyId");
  const deduction = str(f, "deduction");
  if (propertyId && !(await db.property.findFirst({ where: { id: propertyId, userId } }))) return null;
  return {
    kind,
    category: str(f, "category").slice(0, 80) || null,
    schedE: CATEGORIES.some(c => c.key === schedE) ? schedE : null,
    use: USES.some(u => u.key === use) ? use : null,
    propertyId: propertyId || null,
    deduction: deduction === "charity" || deduction === "medical" ? deduction : null,
  };
}

export async function categorize(formData: FormData) {
  const user = await requireMoney();
  const fields = await readFields(user.id, formData);
  const id = str(formData, "id");
  if (!fields) return;
  const ok = await applyFields(id, user.id, fields);
  const match = str(formData, "rule").slice(0, 60);
  if (ok && match.length >= 3) {
    const rule = await db.categoryRule.upsert({
      where: { userId_match: { userId: user.id, match } },
      create: { userId: user.id, match, ...fields },
      update: { ...fields },
    });
    await db.bankTransaction.updateMany({ where: { id, userId: user.id }, data: { ruleId: rule.id } });
    await autoCategorize(user.id);
  }
  refresh();
}

export async function uncategorize(formData: FormData) {
  const user = await requireMoney();
  await clearFields(str(formData, "id"), user.id);
  refresh();
}

// One click: accept every saved suggestion that can be posted as-is.
export async function acceptSuggestions() {
  const user = await requireMoney();
  const pending = await db.bankTransaction.findMany({ where: { userId: user.id, kind: null, suggested: { not: null } } });
  for (const t of pending) {
    const s = parseSuggested(t.suggested);
    if (s) await applyFields(t.id, user.id, s);
  }
  refresh();
}

export async function deleteRule(formData: FormData) {
  const user = await requireMoney();
  await db.categoryRule.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  refresh();
}

export async function saveTaxProfile(formData: FormData) {
  const user = await requireMoney();
  const year = Math.trunc(num(formData, "year"));
  if (year < 2020 || year > 2100) return;
  const money = (k: string) => Math.max(0, Math.min(num(formData, k), 1e9));
  const data = {
    filingStatus: str(formData, "filingStatus") === "mfj" ? "mfj" : "single",
    w2Wages: money("w2Wages"), w2Withheld: money("w2Withheld"), w2SsWages: money("w2SsWages"),
    preTaxAdjust: money("preTaxAdjust"), childrenUnder17: Math.min(Math.trunc(money("childrenUnder17")), 20),
    stateLocalTax: money("stateLocalTax"), otherItemized: money("otherItemized"), otherIncome: money("otherIncome"),
    extraEstimated: money("extraEstimated"), priorYearTax: money("priorYearTax"), priorYearAgi: money("priorYearAgi"),
    suspendedLoss: money("suspendedLoss"),
  };
  await db.taxProfile.upsert({ where: { userId_year: { userId: user.id, year } }, create: { userId: user.id, year, ...data }, update: data });
  revalidatePath("/app/money", "layout");
}
