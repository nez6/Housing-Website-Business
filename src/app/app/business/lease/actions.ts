"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { compileLease, parseClauses, DEFAULT_CLAUSES, type ClauseKey, type LeaseClauses } from "@/lib/lease";
import { hashText } from "@/lib/esign";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) ? n : 0; };
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const done = (id?: string) => revalidatePath(id ? `/app/business/lease/${id}` : "/app/business/lease");

function coreFrom(formData: FormData, propertyName: string, propertyAddress: string) {
  const termStart = str(formData, "termStart"), termEnd = str(formData, "termEnd");
  return {
    unit: str(formData, "unit").slice(0, 80), landlordName: str(formData, "landlordName").slice(0, 120) || "[Landlord]",
    tenantName: str(formData, "tenantName").slice(0, 120) || "[Tenant]", propertyName, propertyAddress,
    rentAmount: Math.max(num(formData, "rentAmount"), 0), dueDay: Math.min(Math.max(Math.round(num(formData, "dueDay")) || 1, 1), 28),
    lateFeeAmount: Math.max(num(formData, "lateFeeAmount"), 0), lateFeeGraceDays: Math.max(Math.round(num(formData, "lateFeeGraceDays")) || 0, 0),
    depositAmount: Math.max(num(formData, "depositAmount"), 0),
    termStart: isDate(termStart) ? termStart : null, termEnd: isDate(termEnd) ? termEnd : null,
    utilitiesIncluded: str(formData, "utilitiesIncluded").slice(0, 200),
  };
}

function clausesFrom(formData: FormData): LeaseClauses {
  const on = (k: string) => formData.get(`${k}_on`) === "on";
  return {
    quietHours: { on: on("quietHours"), start: str(formData, "quietStart") || DEFAULT_CLAUSES.quietHours.start, end: str(formData, "quietEnd") || DEFAULT_CLAUSES.quietHours.end },
    keyAccess: { on: on("keyAccess"), keysIssued: Math.round(num(formData, "keysIssued")) || 1, replacementCost: Math.max(num(formData, "replacementCost"), 0), entryNotice: Math.round(num(formData, "entryNotice")) || 24 },
    petPolicy: { on: on("petPolicy"), allowed: formData.get("petsAllowed") === "on", deposit: Math.max(num(formData, "petDeposit"), 0), restrictions: str(formData, "petRestrictions").slice(0, 200) },
    guestRules: { on: on("guestRules"), maxNights: Math.round(num(formData, "maxNights")) || 7, noticeRequired: formData.get("guestNotice") === "on" },
    hoaRules: { on: on("hoaRules"), text: str(formData, "hoaText").slice(0, 400) },
    maintenance: { on: on("maintenance"), text: str(formData, "maintenanceText").slice(0, 600) || DEFAULT_CLAUSES.maintenance.text },
    houseChecklist: { on: on("houseChecklist") },
  };
}

export async function createLease(formData: FormData) {
  const user = await requireProduct("business");
  const propertyId = str(formData, "propertyId");
  const property = await db.property.findFirst({ where: { id: propertyId, userId: user.id } });
  if (!property) return;
  const core = coreFrom(formData, property.name, property.address ?? "");
  const { propertyName, propertyAddress, ...dbCore } = core; // those two are derived from Property, not Lease columns
  const clauses = DEFAULT_CLAUSES;
  const lease = await db.lease.create({
    data: { userId: user.id, propertyId, ...dbCore, clauses: JSON.stringify(clauses), documentText: compileLease(core, clauses) },
  });
  redirect(`/app/business/lease/${lease.id}`);
}

export async function saveLease(formData: FormData) {
  const user = await requireProduct("business");
  const id = str(formData, "id");
  const lease = await db.lease.findFirst({ where: { id, userId: user.id }, include: { property: true } });
  if (!lease || lease.status !== "draft") return; // signed leases are frozen; void and start a new one instead
  const core = coreFrom(formData, lease.property.name, lease.property.address ?? "");
  const { propertyName: _pn, propertyAddress: _pa, ...dbCore } = core; // derived fields, not Lease columns
  const clauses = clausesFrom(formData);
  await db.lease.update({
    where: { id }, data: { ...dbCore, tenantEmail: str(formData, "tenantEmail").slice(0, 200) || null, clauses: JSON.stringify(clauses), documentText: compileLease(core, clauses) },
  });
  done(id);
}

// Freezes the current draft text and opens it for signing. Editing is locked after this.
export async function sendForSignature(formData: FormData) {
  const user = await requireProduct("business");
  const id = str(formData, "id");
  const lease = await db.lease.findFirst({ where: { id, userId: user.id } });
  if (!lease || lease.status !== "draft" || !lease.tenantName || !(lease.rentAmount > 0)) return;
  await db.lease.update({ where: { id }, data: { status: "sent", signedText: lease.documentText } });
  done(id);
}

// The landlord signs in-app (they're already authenticated, so no separate consent link is needed).
export async function landlordSign(formData: FormData) {
  const user = await requireProduct("business");
  const id = str(formData, "id");
  const consent = formData.get("consent") === "on";
  const name = str(formData, "name");
  const lease = await db.lease.findFirst({ where: { id, userId: user.id } });
  if (!lease || lease.status !== "sent" || !consent || !name || !lease.signedText) return;
  const h = await headers();
  await db.leaseSignature.create({
    data: {
      leaseId: id, role: "landlord", name, consentGiven: true, textHash: hashText(lease.signedText),
      ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null, userAgent: h.get("user-agent"),
    },
  });
  const tenantSigned = await db.leaseSignature.findFirst({ where: { leaseId: id, role: "tenant" } });
  if (tenantSigned) await db.lease.update({ where: { id }, data: { status: "executed" } });
  done(id);
}

export async function voidLease(formData: FormData) {
  const user = await requireProduct("business");
  await db.lease.updateMany({ where: { id: str(formData, "id"), userId: user.id }, data: { status: "voided" } });
  done();
}
