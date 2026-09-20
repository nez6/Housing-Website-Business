"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireMatrixAccess } from "@/lib/entitlements";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(Math.round(n), lo), hi);
const done = () => revalidatePath("/app/house/matrix");

export async function addCriterion(formData: FormData) {
  const user = await requireMatrixAccess();
  const name = str(formData, "name");
  if (!name) return;
  const last = await db.criterion.findFirst({ where: { userId: user.id }, orderBy: { sort: "desc" } });
  await db.criterion.create({ data: { userId: user.id, name, weight: clamp(parseFloat(str(formData, "weight")) || 3, 1, 10), sort: (last?.sort ?? 0) + 1 } });
  done();
}

export async function addPlace(formData: FormData) {
  const user = await requireMatrixAccess();
  const name = str(formData, "name");
  if (!name) return;
  const cost = parseFloat(str(formData, "monthlyCost"));
  const price = parseFloat(str(formData, "price"));
  await db.place.create({ data: { userId: user.id, name, monthlyCost: Number.isFinite(cost) ? cost : null, price: price > 0 ? price : null, notes: str(formData, "notes") || null } });
  done();
}

export async function deleteCriterion(formData: FormData) {
  const user = await requireMatrixAccess();
  await db.criterion.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

export async function deletePlace(formData: FormData) {
  const user = await requireMatrixAccess();
  await db.place.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

// One form saves every weight (w_<criterionId>) and score (s_<placeId>_<criterionId>).
export async function saveMatrix(formData: FormData) {
  const user = await requireMatrixAccess();
  const [criteria, places] = await Promise.all([
    db.criterion.findMany({ where: { userId: user.id } }),
    db.place.findMany({ where: { userId: user.id } }),
  ]);
  const ops = [];
  for (const c of criteria) {
    const w = parseFloat(str(formData, `w_${c.id}`));
    if (Number.isFinite(w)) ops.push(db.criterion.update({ where: { id: c.id }, data: { weight: clamp(w, 1, 10) } }));
    for (const p of places) {
      const raw = str(formData, `s_${p.id}_${c.id}`);
      const key = { placeId_criterionId: { placeId: p.id, criterionId: c.id } };
      if (raw === "") { ops.push(db.placeScore.deleteMany({ where: { placeId: p.id, criterionId: c.id } })); continue; }
      const score = clamp(parseFloat(raw), 0, 10);
      if (!Number.isFinite(score)) continue;
      ops.push(db.placeScore.upsert({ where: key, create: { placeId: p.id, criterionId: c.id, score }, update: { score } }));
    }
  }
  await db.$transaction(ops);
  done();
}
