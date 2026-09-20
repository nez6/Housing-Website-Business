import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasAccess } from "@/lib/entitlements";
import { readReceipt } from "@/lib/uploads";

// Receipts are private: only the owner (with an active subscription) can fetch them.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user || !(await hasAccess(user.id, "business"))) return new NextResponse("Not found", { status: 404 });
  const e = await db.expense.findFirst({ where: { id: (await params).id, userId: user.id } });
  if (!e?.receiptPath) return new NextResponse("Not found", { status: 404 });
  try {
    const body = await readReceipt(e.receiptPath);
    return new NextResponse(new Uint8Array(body), {
      headers: {
        "Content-Type": e.receiptType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(e.receiptName || "receipt")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
