"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashText } from "@/lib/esign";

export async function tenantSign(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const consent = formData.get("consent") === "on";
  const name = String(formData.get("name") ?? "").trim();
  const lease = await db.lease.findUnique({ where: { signToken: token } });
  if (!lease || lease.status !== "sent" || !consent || !name || !lease.signedText) return;
  const already = await db.leaseSignature.findFirst({ where: { leaseId: lease.id, role: "tenant" } });
  if (already) return;
  const h = await headers();
  await db.leaseSignature.create({
    data: {
      leaseId: lease.id, role: "tenant", name, consentGiven: true, textHash: hashText(lease.signedText),
      ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null, userAgent: h.get("user-agent"),
    },
  });
  const landlordSigned = await db.leaseSignature.findFirst({ where: { leaseId: lease.id, role: "landlord" } });
  if (landlordSigned) await db.lease.update({ where: { id: lease.id }, data: { status: "executed" } });
  revalidatePath(`/sign/${token}`);
}
