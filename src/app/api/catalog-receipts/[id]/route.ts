import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasAccess } from "@/lib/entitlements";
import { readReceipt } from "@/lib/uploads";

// Home catalog receipts are private: only the item's owner (with Home Manager access) can fetch them.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user || !(await hasAccess(user.id, "home"))) return new NextResponse("Not found", { status: 404 });
  const item = await db.catalogItem.findFirst({ where: { id: (await params).id, userId: user.id } });
  if (!item?.receiptPath) return new NextResponse("Not found", { status: 404 });
  try {
    const body = await readReceipt(item.receiptPath);
    return new NextResponse(new Uint8Array(body), {
      headers: {
        "Content-Type": item.receiptType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(item.receiptName || "receipt")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
