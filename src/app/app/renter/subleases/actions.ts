"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/entitlements";
import { CHECKLIST, PERMISSIONS, parseChecks } from "@/lib/sublease";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) ? n : 0; };
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const done = () => revalidatePath("/app/renter/subleases");
const thisMonth = () => new Date().toISOString().slice(0, 7);

export async function saveSettings(formData: FormData) {
  const user = await requireRenter();
  const perm = str(formData, "landlordPermission");
  const leaseEnd = str(formData, "leaseEnd");
  const data = {
    landlordPermission: PERMISSIONS.some(([k]) => k === perm) ? perm : "not_asked",
    leaseRent: Math.max(num(formData, "leaseRent"), 0),
    leaseEnd: isDate(leaseEnd) ? leaseEnd : null,
  };
  await db.renterProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  done();
}

export async function toggleCheck(formData: FormData) {
  const user = await requireRenter();
  const key = str(formData, "key");
  if (!CHECKLIST.some(c => c.key === key)) return;
  const p = await db.renterProfile.findUnique({ where: { userId: user.id } });
  const set = new Set(parseChecks(p?.checks));
  set.has(key) ? set.delete(key) : set.add(key);
  const checks = JSON.stringify([...set]);
  await db.renterProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, checks }, update: { checks } });
  done();
}

export async function addSublease(formData: FormData) {
  const user = await requireRenter();
  const room = str(formData, "room").slice(0, 80);
  const rent = num(formData, "rent");
  if (!room || !(rent > 0)) return;
  const start = str(formData, "startDate"), end = str(formData, "endDate");
  await db.sublease.create({
    data: {
      userId: user.id, room, rent, deposit: Math.max(num(formData, "deposit"), 0),
      tenantName: str(formData, "tenantName").slice(0, 80) || null,
      startDate: isDate(start) ? start : null, endDate: isDate(end) ? end : null,
      notes: str(formData, "notes").slice(0, 300) || null,
    },
  });
  done();
}

// Flip agreementSigned / depositPaid / active on one of the user's subleases.
export async function toggleFlag(formData: FormData) {
  const user = await requireRenter();
  const field = str(formData, "field");
  if (field !== "agreementSigned" && field !== "depositPaid" && field !== "active") return;
  const s = await db.sublease.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (s) await db.sublease.update({ where: { id: s.id }, data: { [field]: !s[field] } });
  done();
}

export async function togglePaid(formData: FormData) {
  const user = await requireRenter();
  const s = await db.sublease.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (!s) return;
  const key = { subleaseId_month: { subleaseId: s.id, month: thisMonth() } };
  const existing = await db.subleasePayment.findUnique({ where: key });
  if (existing) await db.subleasePayment.delete({ where: key });
  else await db.subleasePayment.create({ data: { subleaseId: s.id, month: thisMonth(), paidOn: new Date().toISOString().slice(0, 10) } });
  done();
}

export async function deleteSublease(formData: FormData) {
  const user = await requireRenter();
  await db.sublease.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}
