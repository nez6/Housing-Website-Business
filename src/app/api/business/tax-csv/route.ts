import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasAccess } from "@/lib/entitlements";
import { computeTax, defaultStandard } from "@/lib/tax";

// Vendor names are user/bank text: prefix formula characters so Excel/Sheets don't execute them.
const cell = (v: string | number) => {
  let s = String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const r2 = (n: number) => n.toFixed(2);

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user || !(await hasAccess(user.id, "business"))) return new NextResponse("Unauthorized", { status: 401 });
  const q = req.nextUrl.searchParams;
  const prop = await db.property.findFirst({ where: { id: q.get("p") ?? "", userId: user.id } });
  if (!prop) return new NextResponse("Not found", { status: 404 });

  const year = Number(q.get("year")) || new Date().getFullYear();
  const status = q.get("status") === "mfj" ? "mfj" : "single";
  const standard = q.get("std") ? Number(q.get("std")) || 0 : defaultStandard(year, status);
  const [expenses, incomes] = await Promise.all([
    db.expense.findMany({ where: { propertyId: prop.id, userId: user.id } }),
    db.rentIncome.findMany({ where: { propertyId: prop.id, userId: user.id } }),
  ]);
  const t = computeTax(prop, expenses, incomes, year, { standard, otherItemized: Number(q.get("other")) || 0 });

  const rows: (string | number)[][] = [
    [`${prop.name} - ${year} Schedule E worksheet`], [],
    ["Line", "Item", "Direct (100% rental)", "Allocated share", "Deductible", "Personal portion"],
    ["3", "Rents received", "", "", r2(t.rentIncome), ""],
    ...t.lines.filter(l => l.direct || l.allocated || l.personal).map(l => [l.line, l.label, r2(l.direct), r2(l.allocated), r2(l.deductible), r2(l.personal)]),
    ["18", "Depreciation", "", "", r2(t.depreciation), ""],
    ["20", "Total expenses", r2(t.directOnly), r2(t.allocatedTotal), r2(t.totalDeductions), ""],
    ["26", t.netRental >= 0 ? "Net rental income" : "Net rental loss", "", "", r2(t.netRental), ""], [],
    ["Itemized (personal mortgage interest + property tax)", r2(t.scheduleA)],
    ["Standard deduction", r2(t.standard)], [],
    ["Date", "Vendor", "Category", "Use", "Amount", "Has receipt"],
    ...expenses.filter(e => e.date.startsWith(String(year))).sort((a, b) => a.date.localeCompare(b.date)).map(e => [e.date, e.vendor, e.category, e.use, r2(e.amount), e.receiptPath ? "yes" : "no"]),
  ];
  const body = rows.map(r => r.map(cell).join(",")).join("\n");
  return new NextResponse(body, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="tax-sheet-${year}.csv"` },
  });
}
