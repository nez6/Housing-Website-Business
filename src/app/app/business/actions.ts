"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { CATEGORIES, USES } from "@/lib/tax";
import { deleteReceipt, saveReceipt } from "@/lib/uploads";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => parseFloat(str(f, k));
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function saveProperty(formData: FormData) {
  const user = await requireProduct("business");
  const id = str(formData, "id");
  const purchasePrice = num(formData, "purchasePrice");
  const rentalPct = num(formData, "rentalPct");
  const landPct = num(formData, "landPct");
  const name = str(formData, "name");
  if (!name || !(purchasePrice > 0) || !(rentalPct >= 0 && rentalPct <= 100) || !(landPct >= 0 && landPct <= 100)) return;
  const inService = str(formData, "inServiceDate");
  const data = {
    name, address: str(formData, "address") || null, purchasePrice,
    closingCosts: num(formData, "closingCosts") || 0, landPct, rentalPct,
    inServiceDate: isDate(inService) ? inService : null,
  };
  if (id) {
    await db.property.updateMany({ where: { id, userId: user.id }, data });
    revalidatePath("/app/business");
    return;
  }
  const created = await db.property.create({ data: { ...data, userId: user.id } });
  redirect(`/app/business?p=${created.id}`);
}

async function ownedProperty(userId: string, id: string) {
  return db.property.findFirst({ where: { id, userId } });
}

export async function addExpense(formData: FormData) {
  const user = await requireProduct("business");
  const propertyId = str(formData, "propertyId");
  const amount = num(formData, "amount");
  const category = str(formData, "category");
  const use = str(formData, "use");
  const date = str(formData, "date");
  const vendor = str(formData, "vendor");
  if (!(await ownedProperty(user.id, propertyId)) || !(amount > 0) || !vendor || !isDate(date)) return;
  if (!CATEGORIES.some(c => c.key === category) || !USES.some(u => u.key === use)) return;

  const file = formData.get("receipt");
  const receipt = file instanceof File && file.size > 0 ? await saveReceipt(file) : null;
  await db.expense.create({
    data: {
      userId: user.id, propertyId, date, vendor, amount, category, use, note: str(formData, "note") || null,
      receiptPath: receipt?.path, receiptName: receipt?.name, receiptType: receipt?.type,
    },
  });
  revalidatePath("/app/business");
}

export async function deleteExpense(formData: FormData) {
  const user = await requireProduct("business");
  const e = await db.expense.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (!e) return;
  await db.expense.delete({ where: { id: e.id } });
  if (e.receiptPath) await deleteReceipt(e.receiptPath);
  revalidatePath("/app/business");
}

export async function addIncome(formData: FormData) {
  const user = await requireProduct("business");
  const propertyId = str(formData, "propertyId");
  const amount = num(formData, "amount");
  const date = str(formData, "date");
  if (!(await ownedProperty(user.id, propertyId)) || !(amount > 0) || !isDate(date)) return;
  await db.rentIncome.create({ data: { userId: user.id, propertyId, amount, date, note: str(formData, "note") || null } });
  revalidatePath("/app/business");
}

export async function deleteIncome(formData: FormData) {
  const user = await requireProduct("business");
  await db.rentIncome.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  revalidatePath("/app/business");
}
