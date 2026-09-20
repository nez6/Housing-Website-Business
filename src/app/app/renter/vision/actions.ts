"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/entitlements";
import { DIMENSIONS } from "@/lib/wellness";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = () => revalidatePath("/app/renter/vision");

export async function saveVision(formData: FormData) {
  const user = await requireRenter();
  const vision = str(formData, "vision").slice(0, 2000);
  await db.renterProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, vision }, update: { vision } });
  done();
}

export async function addVisionItem(formData: FormData) {
  const user = await requireRenter();
  const dimension = str(formData, "dimension");
  const title = str(formData, "title").slice(0, 160);
  if (!title || !DIMENSIONS.some(d => d.key === dimension)) return;
  const date = str(formData, "targetDate");
  await db.visionItem.create({ data: { userId: user.id, dimension, title, why: str(formData, "why").slice(0, 300) || null, targetDate: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null } });
  done();
}

export async function toggleVisionItem(formData: FormData) {
  const user = await requireRenter();
  const item = await db.visionItem.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (item) await db.visionItem.update({ where: { id: item.id }, data: { done: !item.done } });
  done();
}

export async function deleteVisionItem(formData: FormData) {
  const user = await requireRenter();
  await db.visionItem.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}
