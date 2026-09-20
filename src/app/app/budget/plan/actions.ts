"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { DIMENSIONS } from "@/lib/wellness";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string, fallback = 0) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) ? n : fallback; };
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

export async function saveProfile(formData: FormData) {
  const user = await requireProduct("budget");
  const valid = DIMENSIONS.map(d => d.key);
  const primary = formData.getAll("primary").map(String).filter(k => (valid as string[]).includes(k)).slice(0, 3);
  const notes: Record<string, string> = {};
  for (const d of DIMENSIONS) { const n = str(formData, `note_${d.key}`).slice(0, 200); if (n) notes[d.key] = n; }
  const data = {
    monthlyIncome: Math.max(num(formData, "monthlyIncome"), 0),
    annualGross: Math.max(num(formData, "annualGross"), 0),
    monthlyDebts: Math.max(num(formData, "monthlyDebts"), 0),
    currentSavings: Math.max(num(formData, "currentSavings"), 0),
    savePct: clamp(num(formData, "savePct", 20), 1, 90),
    downPct: clamp(num(formData, "downPct", 5), 0, 100),
    hasHysa: formData.get("hasHysa") === "on",
    has401k: formData.get("has401k") === "on",
    goals: JSON.stringify({ primary, notes }),
  };
  await db.budgetProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  revalidatePath("/app/budget", "layout");
  redirect("/app/budget/plan?saved=1");
}

export async function addGoalHouse(formData: FormData) {
  const user = await requireProduct("budget");
  const name = str(formData, "name");
  const price = num(formData, "price");
  if (!name || !(price > 0)) return;
  await db.place.create({ data: { userId: user.id, name, price } });
  revalidatePath("/app/budget/plan");
}

export async function removeGoalHouse(formData: FormData) {
  const user = await requireProduct("budget");
  await db.place.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  revalidatePath("/app/budget/plan");
}
