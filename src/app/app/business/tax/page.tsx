import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { computeTax, defaultStandard } from "@/lib/tax";

type Params = { p?: string; year?: string; status?: string; std?: string; other?: string };
const money = (n: number) => (n < 0 ? "-" : "") + `$${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

export default async function TaxPage({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireProduct("business");
  const q = await searchParams;
  const prop = await db.property.findFirst({ where: { id: q.p ?? "", userId: user.id } });
  if (!prop) notFound();

  const thisYear = new Date().getFullYear();
  const year = Number(q.year) || thisYear;
  const status = q.status === "mfj" ? "mfj" : "single";
  const standard = q.std ? Number(q.std) || 0 : defaultStandard(year, status);
  const otherItemized = Number(q.other) || 0;

  const [expenses, incomes] = await Promise.all([
    db.expense.findMany({ where: { propertyId: prop.id, userId: user.id } }),
    db.rentIncome.findMany({ where: { propertyId: prop.id, userId: user.id } }),
  ]);
  const t = computeTax(prop, expenses, incomes, year, { standard, otherItemized });
  const years = Array.from(new Set([thisYear, thisYear - 1, ...expenses.map(e => Number(e.date.slice(0, 4))), ...incomes.map(i => Number(i.date.slice(0, 4)))])).sort((a, b) => b - a);
  const csv = `/api/business/tax-csv?p=${prop.id}&year=${year}&status=${status}&std=${standard}&other=${otherItemized}`;
  const used = t.lines.filter(l => l.direct || l.allocated || l.personal);

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <Link href={`/app/business?p=${prop.id}`} className="text-xs text-stone-400 hover:text-ink">← Back to {prop.name}</Link>
          <h1 className="font-serif text-4xl font-bold mt-2 mb-1">{year} tax sheet</h1>
          <p className="text-stone-500">Rental income &amp; expenses (Schedule E), built from your logged costs.</p>
        </div>
        <a href={csv} className="btn-gold">Download CSV</a>
      </div>

      <form method="get" className="card p-6 flex items-end gap-4 flex-wrap">
        <input type="hidden" name="p" value={prop.id} />
        <label><span className="label block mb-1">Tax year</span><select name="year" defaultValue={year} className="field">{years.map(y => <option key={y}>{y}</option>)}</select></label>
        <label><span className="label block mb-1">Filing status</span><select name="status" defaultValue={status} className="field"><option value="single">Single</option><option value="mfj">Married filing jointly</option></select></label>
        <label><span className="label block mb-1">Standard deduction ($)</span><input name="std" type="number" defaultValue={standard} className="field" /></label>
        <label><span className="label block mb-1">Other itemized ($)</span><input name="other" type="number" defaultValue={otherItemized} className="field" /></label>
        <button className="btn">Recalculate</button>
      </form>

      <div className="grid md:grid-cols-3 gap-6">
        {[
          ["Rent received", money(t.rentIncome), "Line 3"],
          ["Total deductions", money(t.totalDeductions), `${money(t.deductibleExpenses)} expenses + ${money(t.depreciation)} depreciation`],
          [t.netRental >= 0 ? "Net rental income" : "Net rental loss", money(t.netRental), "Line 26. Loss rules (passive activity) may limit use of a loss."],
        ].map(([label, value, note]) => (
          <div key={label} className="card p-6"><p className="label mb-2">{label}</p><p className="font-serif text-3xl font-bold">{value}</p><p className="text-[11px] text-stone-400 mt-2">{note}</p></div>
        ))}
      </div>

      <section className="card p-8 overflow-x-auto">
        <h2 className="font-serif text-xl font-bold mb-1">Schedule E worksheet</h2>
        <p className="text-xs text-stone-400 mb-4">Your rented share is {t.rentalPct}%. Shared costs are multiplied by that share; the rest is your personal portion.</p>
        <table className="w-full text-sm">
          <thead><tr className="label text-left"><th className="pb-3">Line</th><th className="pb-3">Item</th><th className="pb-3 text-right">Direct (100% rental)</th><th className="pb-3 text-right">Allocated share</th><th className="pb-3 text-right">Deductible</th><th className="pb-3 text-right">Personal portion</th></tr></thead>
          <tbody className="divide-y divide-stone-100">
            <tr><td className="py-2">3</td><td>Rents received</td><td /><td /><td className="text-right font-semibold text-emerald-600">{money(t.rentIncome)}</td><td /></tr>
            {used.map(l => (
              <tr key={l.key}><td className="py-2">{l.line}</td><td>{l.label}</td><td className="text-right">{money(l.direct)}</td><td className="text-right">{money(l.allocated)}</td><td className="text-right font-semibold">{money(l.deductible)}</td><td className="text-right text-stone-400">{money(l.personal)}</td></tr>
            ))}
            <tr><td className="py-2">18</td><td>Depreciation (27.5-year, {t.rentalPct}% of building{t.depreciation === 0 && !prop.inServiceDate ? "; set the in-service date" : ""})</td><td /><td /><td className="text-right font-semibold">{money(t.depreciation)}</td><td /></tr>
            <tr className="font-bold"><td className="py-3">20</td><td>Total expenses</td><td className="text-right">{money(t.directOnly)}</td><td className="text-right">{money(t.allocatedTotal)}</td><td className="text-right">{money(t.totalDeductions)}</td><td /></tr>
          </tbody>
        </table>
      </section>

      <div className="grid lg:grid-cols-2 gap-8">
        <section className="card p-8">
          <h2 className="font-serif text-xl font-bold mb-1">Direct vs. allocated deductions</h2>
          <p className="text-xs text-stone-400 mb-5">What each layer adds to your write-offs.</p>
          {[
            ["Direct rental costs only", t.directOnly, "Costs that are 100% for the rental"],
            ["+ Allocated share of shared costs", t.allocatedTotal, `${t.rentalPct}% of mortgage interest, insurance, utilities, etc.`],
            ["+ Depreciation", t.depreciation, "Non-cash deduction from the building's cost"],
          ].map(([label, v, note]) => (
            <div key={label as string} className="flex items-start justify-between py-3 border-b border-stone-100 text-sm">
              <div><p className="font-semibold">{label}</p><p className="text-[11px] text-stone-400">{note}</p></div>
              <p className="font-semibold">{money(v as number)}</p>
            </div>
          ))}
          <div className="flex justify-between pt-4 font-bold"><span>Total deductions</span><span>{money(t.totalDeductions)}</span></div>
          {t.directOnly > 0 || t.totalDeductions > 0 ? (
            <p className="text-xs text-stone-500 mt-3">Allocation and depreciation add {money(t.totalDeductions - t.directOnly)} beyond direct costs alone.</p>
          ) : null}
        </section>

        <section className="card p-8">
          <h2 className="font-serif text-xl font-bold mb-1">Itemize vs. standard deduction</h2>
          <p className="text-xs text-stone-400 mb-5">Your personal share of mortgage interest and property tax may be itemized instead (Schedule A).</p>
          <div className="flex justify-between py-3 border-b border-stone-100 text-sm"><span>Personal mortgage interest + property tax</span><span className="font-semibold">{money(t.scheduleA)}</span></div>
          <div className="flex justify-between py-3 border-b border-stone-100 text-sm"><span>Other itemized deductions</span><span className="font-semibold">{money(otherItemized)}</span></div>
          <div className="flex justify-between py-3 border-b border-stone-100 text-sm"><span>Itemized total</span><span className="font-semibold">{money(t.itemized)}</span></div>
          <div className="flex justify-between py-3 text-sm"><span>Standard deduction ({status === "mfj" ? "married filing jointly" : "single"})</span><span className="font-semibold">{money(t.standard)}</span></div>
          <p className={`mt-3 text-sm font-semibold rounded-xl px-4 py-3 ${t.betterToItemize ? "bg-emerald-50 text-emerald-800" : "bg-stone-50 text-stone-700"}`}>
            {t.betterToItemize ? `Itemizing is ${money(t.itemized - t.standard)} higher than the standard deduction.` : `The standard deduction is ${money(t.standard - t.itemized)} higher, so itemizing likely doesn't help.`}
          </p>
          <p className="text-[11px] text-stone-400 mt-2">Standard deduction values are estimates you can edit. The SALT cap is not applied.</p>
        </section>
      </div>

      <p className="text-xs text-stone-400 leading-relaxed max-w-3xl">
        This is an educational estimate, not tax advice. Depreciation uses the mid-month convention with a 27.5-year schedule and ignores recapture, passive-loss and at-risk limits, the qualified business income deduction, and state rules. Have a CPA review before you file.
      </p>
    </div>
  );
}
