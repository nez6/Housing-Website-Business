import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasMoney } from "@/lib/entitlements";
import { loadTax } from "@/lib/money";
import { KINDS } from "@/lib/categorize";
import { CATEGORIES } from "@/lib/tax";

// Neutralize spreadsheet formula injection: bank descriptions are attacker-influenced text.
const cell = (v: string | number) => {
  let s = String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const r2 = (n: number) => n.toFixed(2);

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user || !(await hasMoney(user.id))) return new NextResponse("Unauthorized", { status: 401 });
  const q = req.nextUrl.searchParams;
  const year = Math.trunc(Number(q.get("year"))) || new Date().getFullYear();
  const project = year === new Date().getFullYear() && q.get("ytd") !== "1";
  const { profile: p, result: r, perProperty, projection } = await loadTax(user.id, year, project);
  const txns = await db.bankTransaction.findMany({
    where: { userId: user.id, date: { startsWith: String(year) }, kind: { in: ["biz_income", "biz_expense", "rent_income", "rental_expense", "tax_payment"] } },
    include: { account: { select: { name: true } } }, orderBy: { date: "asc" },
  });
  const charity = await db.bankTransaction.findMany({ where: { userId: user.id, date: { startsWith: String(year) }, deduction: { not: null } }, orderBy: { date: "asc" } });

  const rows: (string | number)[][] = [
    [`${year} federal tax estimate - ${project ? `projected full year (x${projection.factor.toFixed(2)})` : "actual"}`],
    ["Educational estimate for discussion with a CPA. Not a filed return."], [],
    ["Inputs"], ["Filing status", p.filingStatus], ["W-2 wages", r2(p.w2Wages)], ["Federal withheld", r2(p.w2Withheld)],
    ["Children under 17", p.childrenUnder17], ["IRA/HSA/other adjustments", r2(p.preTaxAdjust)], ["State & local income tax", r2(p.stateLocalTax)], [],
    ["Line", "Item", "Amount"],
    ["Sch C 31", "Net profit", r2(r.schedCNet)], ["Sch SE", "Self-employment tax", r2(r.seTax)],
    ...perProperty.map(x => ["Sch E 26", `Net rental: ${x.name}`, r2(x.t.netRental)]),
    ["Sch 1 5", "Rental income/loss allowed", r2(r.rentalAllowed)], ["8582", "Suspended loss carried forward", r2(r.suspendedOut)],
    ["9", "Total income", r2(r.totalIncome)], ["10", "Adjustments", r2(r.adjustments)], ["11", "AGI", r2(r.agi)],
    ["12", r.itemize ? "Itemized deductions" : "Standard deduction", r2(r.itemize ? r.itemized : r.standard)],
    ["13", "QBI deduction", r2(r.qbi)], ["15", "Taxable income", r2(r.taxable)], ["16", "Income tax", r2(r.incomeTax)],
    ["19", "Child tax credit", r2(r.ctc)], ["23", "SE tax + NIIT", r2(r.seTax + r.niit)], ["24", "Total tax", r2(r.totalTax)],
    ["25-26", "Withholding + estimated payments", r2(r.payments)], [r.balance > 0 ? "37" : "34", r.balance > 0 ? "Amount owed" : "Refund", r2(Math.abs(r.balance))], [],
    ["1040-ES due dates", ...r.estimates.due], ["Safe-harbor amount", r2(r.estimates.required)], [],
    ["Transaction detail (Schedule C, Schedule E, tax payments)"],
    ["Date", "Account", "Description", "Kind", "Category", "Amount"],
    ...txns.map(t => [t.date, t.account.name, t.name, KINDS.find(k => k.key === t.kind)?.label ?? "", t.kind === "rental_expense" ? CATEGORIES.find(c => c.key === t.schedE)?.label ?? "" : t.category ?? "", r2(t.amount)]),
    [], ["Schedule A detail (charity, medical)"], ["Date", "Description", "Type", "Amount"],
    ...charity.map(t => [t.date, t.name, t.deduction ?? "", r2(Math.abs(t.amount))]),
  ];
  return new NextResponse(rows.map(x => x.map(cell).join(",")).join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="tax-estimate-${year}.csv"`, "Cache-Control": "no-store" },
  });
}
