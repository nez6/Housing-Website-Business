"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";

// "I opened this one": ticks the HYSA prerequisite in their plan and remembers which bank.
export async function markOpened(formData: FormData) {
  const user = await requireProduct("budget");
  const account = await db.savingsAccountOption.findUnique({ where: { id: String(formData.get("id") ?? "") } });
  const hysaBank = account?.bank ?? (String(formData.get("bank") ?? "").trim().slice(0, 100) || "My high-yield account");
  await db.budgetProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, hasHysa: true, hysaBank },
    update: { hasHysa: true, hysaBank },
  });
  revalidatePath("/app/budget", "layout");
  redirect("/app/budget/savings?opened=1");
}
