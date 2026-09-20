"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { HOUSE_STAGES } from "@/lib/house-template";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = () => revalidatePath("/app/house");

export async function toggleTask(formData: FormData) {
  const user = await requireProduct("house");
  const id = str(formData, "id");
  const task = await db.houseTask.findFirst({ where: { id, userId: user.id } });
  if (task) await db.houseTask.update({ where: { id }, data: { done: !task.done } });
  done();
}

export async function setDueDate(formData: FormData) {
  const user = await requireProduct("house");
  await db.houseTask.updateMany({ where: { id: str(formData, "id"), userId: user.id }, data: { dueDate: str(formData, "dueDate") || null } });
  done();
}

export async function addTask(formData: FormData) {
  const user = await requireProduct("house");
  const stage = str(formData, "stage");
  const title = str(formData, "title");
  if (!title || !HOUSE_STAGES.some(s => s.key === stage)) return;
  const last = await db.houseTask.findFirst({ where: { userId: user.id }, orderBy: { sort: "desc" } });
  await db.houseTask.create({ data: { userId: user.id, stage, title, sort: (last?.sort ?? 0) + 1 } });
  done();
}

export async function deleteTask(formData: FormData) {
  const user = await requireProduct("house");
  await db.houseTask.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}
