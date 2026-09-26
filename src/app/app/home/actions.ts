"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hasAccess, requireProduct } from "@/lib/entitlements";
import { LINK } from "@/lib/budget-builder";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const money = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) && n >= 0 ? n : null; };
const done = () => { revalidatePath("/app/home"); revalidatePath("/app/budget"); };

export async function addHomeTask(formData: FormData) {
  const user = await requireProduct("home");
  const title = str(formData, "title");
  if (!title) return;
  await db.homeTask.create({ data: { userId: user.id, title, area: str(formData, "area") || "General", frequency: str(formData, "frequency") || "weekly", cost: money(formData, "cost") } });
  done();
}

export async function toggleHomeTask(formData: FormData) {
  const user = await requireProduct("home");
  const id = str(formData, "id");
  const t = await db.homeTask.findFirst({ where: { id, userId: user.id } });
  if (t) await db.homeTask.update({ where: { id }, data: { done: !t.done } });
  done();
}

export async function deleteHomeTask(formData: FormData) {
  const user = await requireProduct("home");
  await db.homeTask.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

export async function addCatalogItem(formData: FormData) {
  const user = await requireProduct("home");
  const name = str(formData, "name");
  const type = str(formData, "type") === "want" ? "want" : "have";
  if (!name) return;
  await db.catalogItem.create({ data: { userId: user.id, name, type, category: str(formData, "category") || "General", price: money(formData, "price") } });
  done();
}

export async function deleteCatalogItem(formData: FormData) {
  const user = await requireProduct("home");
  await db.catalogItem.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

// Log what a chore or repair cost as a Budget Planner expense, under the "Home upkeep" line.
export async function logTaskCost(formData: FormData) {
  const user = await requireProduct("home");
  if (!(await hasAccess(user.id, "budget"))) return;
  const t = await db.homeTask.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (!t?.cost) return;
  await db.budgetItem.create({ data: { userId: user.id, amount: t.cost, type: "expense", category: LINK.homeUpkeep, description: t.title, date: new Date().toISOString().slice(0, 10) } });
  done();
}

// "Bought it": log the price as a Budget Planner expense and move the item from wants to have.
export async function buyCatalogItem(formData: FormData) {
  const user = await requireProduct("home");
  if (!(await hasAccess(user.id, "budget"))) return;
  const i = await db.catalogItem.findFirst({ where: { id: str(formData, "id"), userId: user.id, type: "want" } });
  if (!i?.price) return;
  await db.$transaction([
    db.budgetItem.create({ data: { userId: user.id, amount: i.price, type: "expense", category: LINK.homeWants, description: i.name, date: new Date().toISOString().slice(0, 10) } }),
    db.catalogItem.update({ where: { id: i.id }, data: { type: "have" } }),
  ]);
  done();
}
