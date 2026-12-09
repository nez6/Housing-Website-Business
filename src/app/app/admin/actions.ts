"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { syncFromStripe } from "@/lib/payments";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) && n >= 0 ? n : 0; };

export async function syncPayments() {
  await requireAdmin();
  let msg: string;
  try {
    const r = await syncFromStripe();
    msg = `Synced ${r.invoices} invoices and ${r.checkouts} one-time payments from Stripe.`;
  } catch (e) {
    msg = `Sync failed: ${e instanceof Error ? e.message : "unknown error"}`;
  }
  revalidatePath("/app/admin");
  redirect(`/app/admin?msg=${encodeURIComponent(msg)}`);
}

export async function saveAccount(formData: FormData) {
  await requireAdmin();
  const bank = str(formData, "bank").slice(0, 100);
  const url = str(formData, "url");
  const apy = num(formData, "apy");
  if (!bank || !/^https:\/\//.test(url) || !(apy > 0 && apy < 25)) redirect("/app/admin/savings?error=1");
  const insured = ["FDIC", "NCUA", "none"].includes(str(formData, "insured")) ? str(formData, "insured") : "FDIC";
  const data = {
    bank, url: url.slice(0, 500), apy, insured,
    account: str(formData, "account").slice(0, 100) || null,
    minDeposit: num(formData, "minDeposit"), minBalanceForApy: num(formData, "minBalanceForApy"), monthlyFee: num(formData, "monthlyFee"),
    notes: str(formData, "notes").slice(0, 300) || null,
    checkedOn: str(formData, "checkedOn") || new Date().toISOString().slice(0, 10),
  };
  const id = str(formData, "id");
  if (id) await db.savingsAccountOption.update({ where: { id }, data });
  else await db.savingsAccountOption.create({ data });
  revalidatePath("/app/admin/savings");
  revalidatePath("/app/budget/savings");
  redirect("/app/admin/savings");
}

// "Still correct": stamps today's date without changing anything else.
export async function confirmAccount(formData: FormData) {
  await requireAdmin();
  await db.savingsAccountOption.update({ where: { id: str(formData, "id") }, data: { checkedOn: new Date().toISOString().slice(0, 10) } });
  revalidatePath("/app/admin/savings");
  revalidatePath("/app/budget/savings");
}

export async function toggleAccount(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const a = await db.savingsAccountOption.findUnique({ where: { id } });
  if (a) await db.savingsAccountOption.update({ where: { id }, data: { active: !a.active } });
  revalidatePath("/app/admin/savings");
  revalidatePath("/app/budget/savings");
}

export async function deleteAccount(formData: FormData) {
  await requireAdmin();
  await db.savingsAccountOption.deleteMany({ where: { id: str(formData, "id") } });
  revalidatePath("/app/admin/savings");
  revalidatePath("/app/budget/savings");
}
