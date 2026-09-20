"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = () => revalidatePath("/app/home");

export async function addHomeTask(formData: FormData) {
  const user = await requireProduct("home");
  const title = str(formData, "title");
  if (!title) return;
  await db.homeTask.create({ data: { userId: user.id, title, area: str(formData, "area") || "General", frequency: str(formData, "frequency") || "weekly" } });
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
  await db.catalogItem.create({ data: { userId: user.id, name, type, category: str(formData, "category") || "General" } });
  done();
}

export async function deleteCatalogItem(formData: FormData) {
  const user = await requireProduct("home");
  await db.catalogItem.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}
