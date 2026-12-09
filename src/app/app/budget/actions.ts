"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { groupShares, paycheckSavingsLine } from "@/lib/budget-builder";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = () => revalidatePath("/app/budget");

export async function addBudgetItem(formData: FormData) {
  const user = await requireProduct("budget");
  const amount = parseFloat(str(formData, "amount"));
  const type = str(formData, "type");
  const category = str(formData, "category");
  if (!(amount > 0) || !category || !["income", "expense", "savings"].includes(type)) return;
  await db.budgetItem.create({
    data: { userId: user.id, amount, type, category, date: str(formData, "date") || new Date().toISOString().slice(0, 10), description: str(formData, "description") || null },
  });
  done();
}

export async function deleteBudgetItem(formData: FormData) {
  const user = await requireProduct("budget");
  await db.budgetItem.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

export async function setBudgetLimit(formData: FormData) {
  const user = await requireProduct("budget");
  const category = str(formData, "category");
  const amount = parseFloat(str(formData, "amount"));
  if (!category || !(amount > 0)) return;
  await db.budgetLimit.upsert({
    where: { userId_category: { userId: user.id, category } },
    create: { userId: user.id, category, amount },
    update: { amount },
  });
  done();
}

export async function deleteBudgetLimit(formData: FormData) {
  const user = await requireProduct("budget");
  await db.budgetLimit.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

// "Got paid?": logs the paycheck as income and, if ticked, the transfer to savings in the same step.
export async function logPaycheck(formData: FormData) {
  const user = await requireProduct("budget");
  const amount = Math.round(parseFloat(str(formData, "amount")) * 100) / 100;
  const job = str(formData, "job").slice(0, 60) || "Paycheck";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(str(formData, "date")) ? str(formData, "date") : new Date().toISOString().slice(0, 10);
  if (!(amount > 0 && amount < 1_000_000)) redirect("/app/budget?tracker=1");
  const [lines, profile] = await Promise.all([
    db.budgetLine.findMany({ where: { userId: user.id } }),
    db.budgetProfile.findUnique({ where: { userId: user.id } }),
  ]);
  const shares = groupShares(lines);
  const savePct = shares ? shares.savings * 100 : profile?.savePct ?? 20;
  const toSave = Math.round(amount * (savePct / 100) * 100) / 100;
  await db.budgetItem.create({ data: { userId: user.id, type: "income", amount, category: job, date, description: "Paycheck" } });
  if (formData.get("save") === "on" && toSave > 0) {
    await db.budgetItem.create({ data: { userId: user.id, type: "savings", amount: toSave, category: paycheckSavingsLine(lines), date, description: `From ${job} paycheck` } });
  }
  done();
  redirect(`/app/budget?tracker=1&paid=${amount}&job=${encodeURIComponent(job)}${formData.get("save") === "on" ? "&saved=1" : ""}`);
}
