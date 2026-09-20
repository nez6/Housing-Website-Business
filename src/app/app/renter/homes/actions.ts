"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/entitlements";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) ? n : null; };
const done = () => { revalidatePath("/app/renter/homes"); revalidatePath("/app/budget/plan"); };
const STATUSES = ["dreaming", "touring", "offer", "passed"];

export async function addHome(formData: FormData) {
  const user = await requireRenter();
  const name = str(formData, "name").slice(0, 120);
  const price = num(formData, "price");
  if (!name || !price || price <= 0) return;
  const url = str(formData, "url");
  await db.place.create({
    data: {
      userId: user.id, name, price,
      area: str(formData, "area").slice(0, 120) || null,
      bedrooms: num(formData, "bedrooms") != null ? Math.round(num(formData, "bedrooms")!) : null,
      baths: num(formData, "baths"),
      url: /^https?:\/\//i.test(url) ? url.slice(0, 500) : null,
      notes: str(formData, "notes").slice(0, 300) || null,
    },
  });
  done();
}

export async function setHomeStatus(formData: FormData) {
  const user = await requireRenter();
  const status = str(formData, "status");
  if (!STATUSES.includes(status)) return;
  await db.place.updateMany({ where: { id: str(formData, "id"), userId: user.id }, data: { status } });
  done();
}

export async function deleteHome(formData: FormData) {
  const user = await requireRenter();
  await db.place.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}
