"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { DEFAULT_LINES, GROUPS, PRESETS, allocate, goalLines, type Group } from "@/lib/budget-builder";
import { parseGoals } from "@/lib/wellness";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) ? n : 0; };
const done = () => { revalidatePath("/app/budget", "layout"); };

// Split take-home pay into Needs / Wants / Savings and create the lines. Replaces any existing lines.
export async function buildBudget(formData: FormData) {
  const user = await requireProduct("budget");
  const profile = await db.budgetProfile.findUnique({ where: { userId: user.id } });
  if (!profile || !(profile.monthlyIncome > 0)) redirect("/app/budget/plan");
  // Custom split wins if any of its boxes are filled in; otherwise use the chosen preset.
  const custom = (["needs", "wants", "savings"] as const).some(k => str(formData, k) !== "");
  const preset = PRESETS.find(p => p.key === str(formData, "preset")) ?? PRESETS[1];
  const pct: Record<Group, number> = custom ? { needs: num(formData, "needs"), wants: num(formData, "wants"), savings: num(formData, "savings") } : { needs: preset.needs, wants: preset.wants, savings: preset.savings };
  if (Math.abs(pct.needs + pct.wants + pct.savings - 100) > 0.5 || Object.values(pct).some(v => v < 0)) redirect("/app/budget/build?error=sum");
  const defs = [...DEFAULT_LINES];
  const taken = new Set(defs.flatMap(d => [d.name.toLowerCase(), d.parent.toLowerCase()]));
  defs.push(...goalLines(parseGoals(profile.goals).primary, taken));
  const lines = allocate(profile.monthlyIncome, pct, defs);
  await db.$transaction([
    db.budgetLine.deleteMany({ where: { userId: user.id } }),
    db.budgetLine.createMany({ data: lines.map(l => ({ ...l, userId: user.id })) }),
  ]);
  done();
  redirect("/app/budget/build?built=1");
}

// One form saves every expected amount (e_<id>) and removes any line ticked for removal (del_<id>).
export async function saveBudget(formData: FormData) {
  const user = await requireProduct("budget");
  const lines = await db.budgetLine.findMany({ where: { userId: user.id }, select: { id: true } });
  const ops = [];
  for (const l of lines) {
    if (formData.get(`del_${l.id}`) === "on") { ops.push(db.budgetLine.delete({ where: { id: l.id } })); continue; }
    const v = parseFloat(str(formData, `e_${l.id}`));
    if (Number.isFinite(v) && v >= 0) ops.push(db.budgetLine.update({ where: { id: l.id }, data: { expected: v } }));
  }
  await db.$transaction(ops);
  done();
  redirect("/app/budget/build?saved=1");
}

export async function addLine(formData: FormData) {
  const user = await requireProduct("budget");
  const group = str(formData, "group");
  const name = str(formData, "name").slice(0, 80);
  if (!GROUPS.some(g => g.key === group) || !name) return;
  if (await db.budgetLine.findUnique({ where: { userId_name: { userId: user.id, name } } })) return;
  const last = await db.budgetLine.findFirst({ where: { userId: user.id }, orderBy: { sort: "desc" } });
  await db.budgetLine.create({
    data: { userId: user.id, group, name, parent: str(formData, "parent").slice(0, 60) || name, expected: Math.max(num(formData, "expected"), 0), period: str(formData, "period") === "annual" ? "annual" : "monthly", sort: (last?.sort ?? 0) + 1 },
  });
  done();
}

// Apply a number another tool suggested (from Home Manager or the plan) to one line.
export async function applySuggestion(formData: FormData) {
  const user = await requireProduct("budget");
  const amount = num(formData, "amount");
  if (!(amount >= 0)) return;
  await db.budgetLine.updateMany({ where: { userId: user.id, name: str(formData, "name") }, data: { expected: Math.round(amount) } });
  done();
}
