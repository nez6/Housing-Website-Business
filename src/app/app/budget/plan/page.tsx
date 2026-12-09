import Link from "next/link";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { getSeries, latest } from "@/lib/fred";
import { DIMENSIONS, parseGoals } from "@/lib/wellness";
import { ASSUMPTIONS, DTI_LIMITS, dti, houseCosts, monthsToReach, prerequisites, startingTrack } from "@/lib/readiness";
import { addGoalHouse, removeGoalHouse, saveProfile } from "./actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const when = (months: number) => {
  if (!Number.isFinite(months)) return "Not on track";
  if (months === 0) return "Ready now";
  const d = new Date(); d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
};

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireProduct("budget");
  const { saved } = await searchParams;
  const [profile, houses, mortgage] = await Promise.all([
    db.budgetProfile.findUnique({ where: { userId: user.id } }),
    db.place.findMany({ where: { userId: user.id, price: { not: null } }, orderBy: { price: "asc" } }),
    getSeries("MORTGAGE30US"),
  ]);
  // Variable income (part-time jobs, tips): average of the last three full months of logged income.
  const since = new Date(); since.setDate(1); since.setMonth(since.getMonth() - 3);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const recent = await db.budgetItem.findMany({ where: { userId: user.id, type: "income", date: { gte: since.toISOString().slice(0, 10), lt: `${thisMonth}-01` } }, select: { amount: true, date: true } });
  const loggedMonths = new Set(recent.map(r => r.date.slice(0, 7))).size;
  const avgIncome = loggedMonths ? recent.reduce((s, r) => s + r.amount, 0) / loggedMonths : 0;
  const rate = Math.round((latest(mortgage)?.value ?? 7) * 100) / 100;
  const v = profile ?? { monthlyIncome: 0, annualGross: 0, monthlyDebts: 0, currentSavings: 0, savePct: 20, downPct: 5, hasHysa: false, has401k: false, goals: "{}" };
  const goals = parseGoals(v.goals);
  const prereqs = prerequisites(v);
  const track = startingTrack(prereqs);
  const monthlySave = v.monthlyIncome * (v.savePct / 100);
  const apy = v.hasHysa ? ASSUMPTIONS.hysaApy : ASSUMPTIONS.regularApy;
  const rows = houses.map(h => {
    const c = houseCosts(h.price!, v.downPct, rate);
    return { h, c, d: dti(c.monthly, v.monthlyDebts, v.annualGross), months: monthsToReach(c.cashNeeded, v.currentSavings, monthlySave, apy) };
  });

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div>
        <Link href="/app/budget" className="text-xs text-stone-400 hover:text-ink">← Budget Planner</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">{profile ? "Your plan" : "Let's set up your plan"}</h1>
        <p className="text-stone-500 max-w-2xl">Four quick steps. We turn your answers into a clear definition of &ldquo;ready to buy&rdquo; and tell you which program to start with.</p>
        {!profile && <Link href="/app/budget?tracker=1" className="text-xs text-stone-400 hover:text-ink underline">Skip to the tracker for now</Link>}
      </div>
      {saved && <p className="card p-4 text-sm bg-emerald-50 border-emerald-200 text-emerald-800">Saved. Your results are below.</p>}

      <form action={saveProfile} className="space-y-8">
        <section className="card p-8">
          <p className="label text-gold mb-1">Step 1</p>
          <h2 className="font-serif text-2xl font-bold mb-4">What does your money look like today?</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <label className="block"><span className="label block mb-1">How much do you take home each month? ($, after taxes)</span><input name="monthlyIncome" type="number" min={0} step="any" defaultValue={v.monthlyIncome || ""} required className="field" /><span className="text-[11px] text-stone-400">{avgIncome > 0 ? <>Your logged paychecks average <b>{money(avgIncome)}</b> a month (last {loggedMonths} month{loggedMonths === 1 ? "" : "s"}).</> : "More than one job, or hours that change? Add up a typical month, and lean low."}</span></label>
            <label className="block"><span className="label block mb-1">How much do you have saved right now? ($)</span><input name="currentSavings" type="number" min={0} step="any" defaultValue={v.currentSavings || ""} className="field" /></label>
            <label className="block"><span className="label block mb-1">Yearly salary before taxes ($)</span><input name="annualGross" type="number" min={0} step="any" defaultValue={v.annualGross || ""} className="field" /><span className="text-[11px] text-stone-400">Lenders use this to check your debt-to-income.</span></label>
            <label className="block"><span className="label block mb-1">Monthly debt payments ($)</span><input name="monthlyDebts" type="number" min={0} step="any" defaultValue={v.monthlyDebts || ""} className="field" /><span className="text-[11px] text-stone-400">Car, student loans, credit card minimums. Not rent or utilities.</span></label>
          </div>
        </section>

        <section className="card p-8">
          <p className="label text-gold mb-1">Step 2</p>
          <h2 className="font-serif text-2xl font-bold mb-1">What are your primary goals?</h2>
          <p className="text-sm text-stone-500 mb-5">Wellness has nine dimensions. Choose up to three that matter most right now, and write a goal for any of them.</p>
          <div className="grid md:grid-cols-2 gap-4">
            {DIMENSIONS.map(d => (
              <div key={d.key} className="rounded-2xl border border-stone-200 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" name="primary" value={d.key} defaultChecked={goals.primary.includes(d.key)} className="mt-1 accent-[#b8893a]" />
                  <span><span className="font-semibold block">{d.label}</span><span className="text-xs text-stone-400">{d.prompt}</span></span>
                </label>
                <input name={`note_${d.key}`} defaultValue={goals.notes[d.key] ?? ""} placeholder="My goal (optional)" maxLength={200} className="field mt-3" />
              </div>
            ))}
          </div>
        </section>

        <section className="card p-8">
          <p className="label text-gold mb-1">Step 3</p>
          <h2 className="font-serif text-2xl font-bold mb-1">How much will you save to get your home?</h2>
          <p className="text-sm text-stone-500 mb-4">This is your definition of ready: the percent of your take-home you commit to saving, and the down payment you&apos;re aiming for.</p>
          <div className="grid md:grid-cols-2 gap-4">
            <label className="block"><span className="label block mb-1">Save this % of my take-home pay</span><input name="savePct" type="number" min={1} max={90} step="any" defaultValue={v.savePct} className="field" /></label>
            <label className="block"><span className="label block mb-1">Down payment I&apos;m aiming for</span>
              <select name="downPct" defaultValue={String(v.downPct)} className="field">
                {[3.5, 5, 10, 15, 20].map(p => <option key={p} value={p}>{p}% down{p < 20 ? " (mortgage insurance likely)" : ""}</option>)}
              </select>
            </label>
          </div>
          {v.monthlyIncome > 0 && <p className="text-sm text-stone-600 mt-4">That&apos;s <b>{money(monthlySave)}</b> a month.</p>}
        </section>

        <section className="card p-8">
          <p className="label text-gold mb-1">Step 4</p>
          <h2 className="font-serif text-2xl font-bold mb-1">Program prerequisites</h2>
          <p className="text-sm text-stone-500 mb-4">Before the buying program, three foundations. If any are missing, the Renter Playbook is your first program.</p>
          <div className="space-y-3">
            <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" name="hasHysa" defaultChecked={v.hasHysa} className="mt-1 accent-[#b8893a]" /><span><span className="font-semibold block">I have a high-yield savings account</span><span className="text-xs text-stone-400">{prereqs[0].detail}</span>{!v.hasHysa && <Link href="/app/budget/savings" className="block text-xs text-gold font-semibold mt-1">Don&apos;t have one yet? Find one that fits you →</Link>}</span></label>
            <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" name="has401k" defaultChecked={v.has401k} className="mt-1 accent-[#b8893a]" /><span><span className="font-semibold block">I&apos;ve started a 401(k)</span><span className="text-xs text-stone-400">{prereqs[1].detail}</span></span></label>
            <p className="text-sm"><span className="font-semibold">Savings of ${ASSUMPTIONS.minSavings.toLocaleString()}–${ASSUMPTIONS.targetSavings.toLocaleString()}:</span> <span className="text-stone-500">we check this against the amount you entered in Step 1.</span></p>
          </div>
        </section>
        <button className="btn-gold">{profile ? "Update my plan" : "Save my plan"}</button>
      </form>

      {profile && (
        <>
          <section className="card p-6 flex items-center justify-between gap-4 flex-wrap">
            <div><p className="label text-gold mb-1">Next</p><p className="font-serif text-2xl font-bold">Turn your plan into a monthly budget.</p><p className="text-sm text-stone-500">Choose how to split your {money(v.monthlyIncome)} take-home between needs, wants and savings.</p></div>
            <Link href="/app/budget/build" className="btn-gold">Build my budget</Link>
          </section>

          <section className="card p-8">
            <p className="label text-gold mb-1">Your first program</p>
            <h2 className="font-serif text-3xl font-bold mb-2">{track === "buy" ? "You're ready to start the buying track." : "Start with the Renter Playbook."}</h2>
            <p className="text-stone-600 mb-5">{track === "buy" ? "You have the foundations. Follow the course to buy your house, and use Get The House to run the process." : "Build the foundations first. House hack the place you rent to save faster, then move to buying."}</p>
            <ul className="space-y-2 mb-6">
              {prereqs.map(p => <li key={p.key} className="flex gap-3 text-sm"><span className={p.met ? "text-emerald-600" : "text-rose-500"}>{p.met ? "✓" : "○"}</span><span><span className="font-semibold">{p.label}.</span> <span className="text-stone-500">{p.detail}</span></span></li>)}
            </ul>
            <div className="flex gap-3 flex-wrap">
              {track === "buy" ? (<><Link href="/app/course" className="btn-gold">Open the course</Link><Link href="/app/house" className="btn-ghost !border !border-stone-200">Get The House</Link></>) : (<Link href="/app/playbook" className="btn-gold">Open the Renter Playbook</Link>)}
            </div>
          </section>

          <section className="card p-8">
            <p className="label text-gold mb-1">Definition of ready</p>
            <h2 className="font-serif text-2xl font-bold mb-2">What does each goal house need?</h2>
            <p className="text-sm text-stone-600 mb-5"><b>Ready</b> means your three prerequisites are done, and you&apos;ve saved enough cash for the down payment ({v.downPct}%), closing costs (about {ASSUMPTIONS.closingPct}%) and {ASSUMPTIONS.reserveMonths} months of housing costs in reserve, with a debt-to-income that lenders are comfortable with (often housing up to {DTI_LIMITS.housing}% and all debts up to {DTI_LIMITS.total}% of gross income, though some programs allow more). Today&apos;s 30-year rate: {rate}%.</p>
            <form action={addGoalHouse} className="flex gap-2 flex-wrap mb-6">
              <input name="name" placeholder="Goal house (name or area)" className="field !w-64" />
              <input name="price" type="number" min={1} step="any" placeholder="Price ($)" className="field !w-40" />
              <button className="btn">Add goal house</button>
            </form>
            {rows.length === 0 ? <p className="text-sm text-stone-500">Add a house you&apos;d like to buy to see its costs and your date.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[820px]">
                  <thead><tr className="text-left label"><th className="pb-3 pr-3">Goal house</th><th className="pb-3 pr-3">Down payment</th><th className="pb-3 pr-3">Closing</th><th className="pb-3 pr-3">Reserves</th><th className="pb-3 pr-3">Cash needed</th><th className="pb-3 pr-3">Monthly cost</th><th className="pb-3 pr-3">Debt-to-income</th><th className="pb-3 pr-3">Ready by</th><th /></tr></thead>
                  <tbody className="divide-y divide-stone-100">
                    {rows.map(({ h, c, d, months }) => (
                      <tr key={h.id}>
                        <td className="py-3 pr-3"><span className="font-semibold block">{h.name}</span><span className="text-xs text-stone-400">{money(h.price!)}</span></td>
                        <td className="py-3 pr-3">{money(c.down)}</td>
                        <td className="py-3 pr-3">{money(c.closing)}</td>
                        <td className="py-3 pr-3">{money(c.reserves)}</td>
                        <td className="py-3 pr-3 font-semibold">{money(c.cashNeeded)}</td>
                        <td className="py-3 pr-3">{money(c.monthly)}{v.monthlyIncome > 0 && <span className="block text-xs text-stone-400">{Math.round((c.monthly / v.monthlyIncome) * 100)}% of take-home</span>}</td>
                        <td className="py-3 pr-3">{d ? <><span className={`font-semibold ${d.ok ? "text-emerald-600" : "text-rose-500"}`}>{d.total.toFixed(0)}%</span><span className="block text-xs text-stone-400">housing {d.housing.toFixed(0)}%{d.ok ? "" : ", above guideposts"}</span></> : <span className="text-xs text-stone-400">Add your salary</span>}</td>
                        <td className="py-3 pr-3 font-semibold">{when(months)}{track === "renter" && Number.isFinite(months) && <span className="block text-xs font-normal text-amber-700">after prerequisites</span>}</td>
                        <td className="py-3"><form action={removeGoalHouse}><input type="hidden" name="id" value={h.id} /><button aria-label={`Remove ${h.name}`} className="text-stone-300 hover:text-rose-500 cursor-pointer">✕</button></form></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-stone-400 mt-5 leading-relaxed">Estimates only. Monthly cost = principal and interest on a 30-year loan at today&apos;s rate, plus about {ASSUMPTIONS.taxInsurancePct}% of the price a year for taxes and insurance (yours may be higher, with HOA fees or mortgage insurance). Dates assume {ASSUMPTIONS.hysaApy}% APY with a high-yield account, {ASSUMPTIONS.regularApy}% without. Goal houses also appear in your <Link href="/app/house/matrix" className="underline">decision matrix</Link>, and removing one here removes it there.</p>
          </section>

          {goals.primary.length > 0 && (
            <section className="card p-8">
              <p className="label text-gold mb-1">Your goals</p>
              <h2 className="font-serif text-2xl font-bold mb-4">Budget for what matters to you</h2>
              <ul className="space-y-4">
                {DIMENSIONS.filter(d => goals.primary.includes(d.key)).map(d => (
                  <li key={d.key}>
                    <p className="font-semibold">{d.label}{goals.notes[d.key] && <span className="font-normal text-stone-600">: {goals.notes[d.key]}</span>}</p>
                    <p className="text-xs text-stone-400 mb-2">Categories to track in your budget</p>
                    <div className="flex gap-2 flex-wrap">{d.categories.map(c => <span key={c} className="rounded-full bg-stone-100 px-3 py-1 text-xs">{c}</span>)}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
