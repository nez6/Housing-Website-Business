"use server";

import { revalidatePath } from "next/cache";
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
