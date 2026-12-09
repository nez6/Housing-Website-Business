import Link from "next/link";
import { requireMoney } from "@/lib/entitlements";
import { loadTax } from "@/lib/money";
import { hasExactTable } from "@/lib/tax1040";
import { saveTaxProfile } from "../actions";

const ALWAYS = new Set(["Total income", "Adjusted gross income", "Taxable income", "Total tax"]);
const money = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString()}`;

export default async function MoneyTaxPage({ searchParams }: { searchParams: Promise<{ year?: string; ytd?: string }> }) {
  const user = await requireMoney();
  const q = await searchParams;
  const thisYear = new Date().getFullYear();
  const year = Number(q.year) || thisYear;
  const isCurrent = year === thisYear;
  const project = isCurrent && q.ytd !== "1";
  const { profile, saved, inputs, result: r, perProperty, projection, table } = await loadTax(user.id, year, project);
  const p = profile;

  const rows: [string, string, number, string?][] = [
    ["1a", "Wages (W-2 box 1)", p.w2Wages],
    ["2b/3b", "Interest and dividends (bank)", inputs.interestDividends],
    ["8", "Other income you entered", p.otherIncome],
    ["Sch 1, 3", "Side business profit (Schedule C)", r.schedCNet],
    ["Sch 1, 5", "Rental income/loss allowed (Schedule E)", r.rentalAllowed, r.suspendedOut > 0 ? `${money(r.suspendedOut)} of loss carried forward (passive limit)` : undefined],
    ["9", "Total income", r.totalIncome],
    ["10", "Adjustments (½ SE tax, IRA/HSA)", -r.adjustments],
    ["11", "Adjusted gross income", r.agi],
    ["12", r.itemize ? "Itemized deductions (Schedule A)" : "Standard deduction", -(r.itemize ? r.itemized : r.standard)],
    ...(r.nonItemizerGift ? [["12", "Charitable gifts (non-itemizer)", -r.nonItemizerGift] as [string, string, number]] : []),
    ["13", "Qualified business income deduction", -r.qbi],
    ["15", "Taxable income", r.taxable],
    ["16", "Income tax", r.incomeTax, `Top bracket ${(r.marginal * 100).toFixed(0)}%`],
    ["19", "Child tax credit", -r.ctc],
    ["23", "Self-employment tax", r.seTax],
    ["23", "Net investment income tax", r.niit],
    ["24", "Total tax", r.totalTax],
    ["25", "Federal income tax withheld", -p.w2Withheld],
    ["26", "Estimated payments", -(r.payments - p.w2Withheld)],
  ];
  const field = (name: keyof typeof p, label: string, hint?: string) => (
    <label><span className="label block mb-1">{label}</span><input name={name} type="number" step="0.01" min="0" defaultValue={Number(p[name]) || ""} className="field" />{hint && <span className="text-[11px] text-stone-400">{hint}</span>}</label>
  );

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <Link href="/app/money" className="text-xs text-stone-400 hover:text-ink">← Money &amp; taxes</Link>
          <h1 className="font-serif text-4xl font-bold mt-2 mb-1">{year} federal tax estimate</h1>
          <p className="text-stone-500">Form 1040 built from your W-2, bank feed, side business and rentals.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <form method="get" className="flex gap-2">
            <select name="year" defaultValue={year} className="field !py-2 !w-auto">{[thisYear, thisYear - 1].map(y => <option key={y}>{y}</option>)}</select>
            {isCurrent && <select name="ytd" defaultValue={project ? "" : "1"} className="field !py-2 !w-auto"><option value="">Projected full year</option><option value="1">Actual so far</option></select>}
            <button className="btn !py-2">Show</button>
          </form>
          <a href={`/api/money/tax-csv?year=${year}${project ? "" : "&ytd=1"}`} className="btn-gold">Download CPA packet</a>
        </div>
      </div>

      {!hasExactTable(year) && <p className="card px-6 py-4 text-sm text-amber-800 bg-amber-50">The IRS figures for {year} aren&apos;t in the app yet, so this uses the latest year&apos;s brackets.</p>}
      {project && projection.factor > 1.01 && <p className="text-xs text-stone-500">Bank-based items are projected to a full year (×{projection.factor.toFixed(2)}, from data starting {projection.from}). W-2 and the numbers you enter below are taken as full-year amounts.</p>}

      <div className="grid md:grid-cols-4 gap-6">
        {[
          ["Total tax", money(r.totalTax), `${(r.effectiveRate * 100).toFixed(1)}% of total income`],
          ["Paid so far", money(r.payments), "Withholding + estimated payments"],
          [r.balance > 0 ? "You'd owe" : "Refund", money(Math.abs(r.balance)), "At filing, if nothing changes"],
          ["Next estimated payment", r.estimates.next ? money(r.estimates.next.amount) : "None needed", r.estimates.next ? `Due ${r.estimates.next.date}` : r.estimates.needed ? "No dates left this year" : "Under $1,000 owed or safe harbor met"],
        ].map(([l, v, n]) => (
          <div key={l} className="card p-6"><p className="label mb-2">{l}</p><p className={`font-serif text-2xl font-bold ${l === "You'd owe" ? "text-rose-600" : ""}`}>{v}</p><p className="text-[11px] text-stone-400 mt-1">{n}</p></div>
        ))}
      </div>

      <section className="card p-6 md:p-8 overflow-x-auto">
        <h2 className="font-serif text-xl font-bold mb-4">Form 1040 summary</h2>
        <table className="w-full text-sm min-w-[480px]">
          <tbody className="divide-y divide-stone-100">
            {rows.filter(([, label, v]) => v !== 0 || ALWAYS.has(label)).map(([line, label, v, note], i) => (
              <tr key={i} className={ALWAYS.has(label) ? "font-bold" : ""}>
                <td className="py-2 text-xs text-stone-400 w-20">{line}</td>
                <td className="py-2">{label}{note && <span className="block text-[11px] text-stone-400 font-normal">{note}</span>}</td>
                <td className="py-2 text-right">{money(v)}</td>
              </tr>
            ))}
            <tr className="font-bold text-base"><td /><td className="py-3">{r.balance > 0 ? "Amount you owe (37)" : "Refund (34)"}</td><td className={`py-3 text-right ${r.balance > 0 ? "text-rose-600" : "text-emerald-600"}`}>{money(Math.abs(r.balance))}</td></tr>
          </tbody>
        </table>
      </section>

      <div className="grid lg:grid-cols-2 gap-8">
        <section className="card p-6 md:p-8">
          <h2 className="font-serif text-xl font-bold mb-1">Rentals (Schedule E)</h2>
          <p className="text-xs text-stone-400 mb-4">From the House Hacking Business, including bank transactions you tagged as rental.</p>
          {perProperty.length === 0 ? <p className="text-sm text-stone-400">No properties. <Link href="/app/business" className="underline">Add one</Link>.</p> : perProperty.map(x => (
            <div key={x.id} className="flex justify-between py-2 border-b border-stone-100 text-sm">
              <Link href={`/app/business/tax?p=${x.id}&year=${year}`} className="hover:underline">{x.name}</Link>
              <span>{money(x.t.rentIncome)} rent − {money(x.t.totalDeductions)} deductions = <b>{money(x.t.netRental)}</b></span>
            </div>
          ))}
          {r.rentalBeforeCarry < 0 && <p className="text-xs text-stone-500 mt-3">Rental loss allowance at your income: {money(r.lossAllowance)} (phases out between $100k and $150k MAGI).</p>}
        </section>
        <section className="card p-6 md:p-8">
          <h2 className="font-serif text-xl font-bold mb-1">Deductions</h2>
          <p className="text-xs text-stone-400 mb-4">Whichever is larger is used.</p>
          {[
            ["SALT: state/local tax + your share of property tax", r.salt, `capped at ${money(r.saltCap)}`],
            ["Your share of mortgage interest", r.mortgageInterest, ""],
            ["Charity (tagged transactions)", r.charityItemized, table.charityFloorPct ? "after the 0.5% of AGI floor" : ""],
            ["Medical above 7.5% of AGI", r.medical, ""],
            ["Other itemized", p.otherItemized, ""],
          ].map(([l, v, n]) => <div key={l as string} className="flex justify-between py-1.5 text-sm"><span>{l}{n && <span className="text-[11px] text-stone-400"> ({n})</span>}</span><span>{money(v as number)}</span></div>)}
          <div className="flex justify-between py-2 border-t border-stone-200 mt-2 text-sm font-semibold"><span>Itemized total</span><span>{money(r.itemized)}</span></div>
          <div className="flex justify-between py-1 text-sm font-semibold"><span>Standard deduction</span><span>{money(r.standard)}</span></div>
        </section>
      </div>

      <form action={saveTaxProfile} className="card p-6 md:p-8 space-y-5">
        <input type="hidden" name="year" value={year} />
        <div>
          <h2 className="font-serif text-xl font-bold">What the bank can&apos;t see</h2>
          <p className="text-sm text-stone-500">{saved ? "Saved." : "Not saved yet: wages default to your Budget Planner gross salary."} Use your latest pay stub&apos;s year-to-date figures, scaled to the full year.</p>
        </div>
        <div className="grid md:grid-cols-4 gap-4">
          <label><span className="label block mb-1">Filing status</span><select name="filingStatus" defaultValue={p.filingStatus} className="field"><option value="single">Single</option><option value="mfj">Married filing jointly</option></select></label>
          {field("w2Wages", "W-2 wages (box 1)", "Gross pay minus pre-tax 401(k)/health")}
          {field("w2Withheld", "Federal tax withheld (box 2)")}
          {field("w2SsWages", "Social Security wages (box 3)", "Blank = same as box 1")}
          {field("childrenUnder17", "Children under 17")}
          {field("preTaxAdjust", "IRA / HSA / student loan interest", "Contributions made outside payroll")}
          {field("otherIncome", "Other income", "1099s, interest not in linked banks")}
          {field("stateLocalTax", "State & local income tax paid")}
          {field("otherItemized", "Other itemized deductions")}
          {field("extraEstimated", "Estimated tax paid elsewhere", "Payments not in linked accounts")}
          {field("priorYearTax", "Last year's total tax", "Form 1040 line 24, for safe harbor")}
          {field("priorYearAgi", "Last year's AGI")}
          {field("suspendedLoss", "Rental loss carried in", "From last year's Form 8582")}
        </div>
        <button className="btn">Save and recalculate</button>
      </form>

      <p className="text-xs text-stone-400 leading-relaxed max-w-3xl">
        Educational estimate, not tax advice. Federal only. Not modeled: state tax, AMT, the additional 0.9% Medicare tax, refundable credit limits, education and energy credits, the OBBBA tips/overtime/senior deductions, QBI above the income threshold, and depreciation recapture. Have a CPA review before you file.
      </p>
    </div>
  );
}
