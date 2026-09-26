import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { GROUPS, PRESETS, monthlyOf } from "@/lib/budget-builder";
import { addLine, buildBudget, saveBudget } from "./actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

export default async function BuildPage({ searchParams }: { searchParams: Promise<{ error?: string; built?: string; saved?: string; rebuild?: string }> }) {
  const user = await requireProduct("budget");
  const sp = await searchParams;
  const [profile, lines] = await Promise.all([
    db.budgetProfile.findUnique({ where: { userId: user.id } }),
    db.budgetLine.findMany({ where: { userId: user.id }, orderBy: { sort: "asc" } }),
  ]);
  if (!profile || !(profile.monthlyIncome > 0)) redirect("/app/budget/plan");
  const income = profile.monthlyIncome;
  const building = lines.length === 0 || sp.rebuild === "1";

  // Step 1: decide what you want your money to do.
  if (building) {
    return (
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <Link href="/app/budget" className="text-xs text-stone-400 hover:text-ink">← Budget Planner</Link>
          <h1 className="font-serif text-4xl font-bold mt-2 mb-2">What do you want your money to do?</h1>
          <p className="text-stone-500">You take home {money(income)} a month. Choose how to split it between Needs, Wants and Savings. We&apos;ll build your budget lines from that, and you can change every one.</p>
        </div>
        {sp.error === "sum" && <p className="card p-4 text-sm bg-rose-50 border-rose-200 text-rose-800">The three percentages need to add up to 100.</p>}
        {lines.length > 0 && <p className="card p-4 text-sm bg-amber-50 border-amber-200 text-amber-900">Rebuilding replaces your current budget lines and the amounts you set. Your logged transactions stay.</p>}
        <form action={buildBudget} className="space-y-6">
          <div className="grid md:grid-cols-3 gap-4">
            {PRESETS.map((p, i) => (
              <label key={p.key} className="card p-5 cursor-pointer has-[:checked]:ring-2 has-[:checked]:ring-gold/60 block">
                <input type="radio" name="preset" value={p.key} defaultChecked={i === 1} className="sr-only peer" />
                <p className="font-serif text-xl font-bold">{p.label}</p>
                <p className="text-2xl font-serif font-bold text-gold my-1">{p.needs} / {p.wants} / {p.savings}</p>
                <p className="text-xs text-stone-400 mb-2">Needs / Wants / Savings</p>
                <p className="text-sm text-stone-500">{p.note}</p>
                <p className="text-xs text-stone-400 mt-2">Saves {money((income * p.savings) / 100)} a month</p>
              </label>
            ))}
          </div>
          <div className="card p-6">
            <p className="font-semibold mb-1">Or set your own split</p>
            <p className="text-xs text-stone-400 mb-4">Fill these in to use them instead of a preset. They must add up to 100.</p>
            <div className="grid grid-cols-3 gap-3">
              {GROUPS.map(g => <label key={g.key} className="block"><span className="label block mb-1">{g.label} %</span><input name={g.key} type="number" min={0} max={100} step="any" placeholder="—" className="field" /></label>)}
            </div>
          </div>
          <button className="btn-gold">Build my budget</button>
        </form>
      </div>
    );
  }

  // Step 2: edit the lines.
  const total = (g: string) => lines.filter(l => l.group === g).reduce((s, l) => s + monthlyOf(l), 0);
  const all = lines.reduce((s, l) => s + monthlyOf(l), 0);
  const parentsOf = (g: string) => Array.from(new Set(lines.filter(l => l.group === g).map(l => l.parent)));

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Link href="/app/budget" className="text-xs text-stone-400 hover:text-ink">← Budget Planner</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Your budget</h1>
        <p className="text-stone-500">Set the most you want to spend on each line. Annual lines (like vacations) are yearly amounts.</p>
      </div>
      {(sp.built || sp.saved) && <p className="card p-4 text-sm bg-emerald-50 border-emerald-200 text-emerald-800">{sp.built ? "Your budget is built. Adjust any line below." : "Saved."}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {GROUPS.map(g => <div key={g.key} className="card p-5"><p className="label mb-1">{g.label}</p><p className="font-serif text-2xl font-bold">{money(total(g.key))}</p><p className="text-[11px] text-stone-400">{((total(g.key) / income) * 100).toFixed(0)}% of take-home</p></div>)}
        <div className={`card p-5 ${all > income ? "border-rose-300" : ""}`}><p className="label mb-1">Total planned</p><p className={`font-serif text-2xl font-bold ${all > income ? "text-rose-600" : ""}`}>{money(all)}</p><p className="text-[11px] text-stone-400">of {money(income)} take-home{all > income ? ": over budget" : ""}</p></div>
      </div>

      <form action={saveBudget} className="space-y-6">
        {GROUPS.map(g => (
          <section key={g.key} className="card p-6">
            <h2 className="font-serif text-2xl font-bold">{g.label}</h2>
            <p className="text-sm text-stone-500 mb-4">{g.blurb}</p>
            <table className="w-full text-sm">
              <thead><tr className="text-left label"><th className="pb-2">Line</th><th className="pb-2 w-36">Expected max</th><th className="pb-2 w-16 text-center">Remove</th></tr></thead>
              <tbody>
                {parentsOf(g.key).map(parent => (
                  <RowsFor key={parent} parent={parent} rows={lines.filter(l => l.group === g.key && l.parent === parent)} />
                ))}
              </tbody>
            </table>
          </section>
        ))}
        <button className="btn-gold">Save my budget</button>
      </form>

      <form action={addLine} className="card p-6">
        <h2 className="font-serif text-xl font-bold mb-3">Add a line</h2>
        <div className="grid md:grid-cols-[140px_1fr_1fr_120px_120px_auto] gap-3">
          <select name="group" className="field">{GROUPS.map(g => <option key={g.key} value={g.key}>{g.label}</option>)}</select>
          <input name="name" required maxLength={80} placeholder="Line, e.g. Pet care" className="field" />
          <input name="parent" maxLength={60} placeholder="Under heading (optional)" className="field" />
          <input name="expected" type="number" min={0} step="any" placeholder="Expected max" className="field" />
          <select name="period" className="field"><option value="monthly">Monthly</option><option value="annual">Annual</option></select>
          <button className="btn">Add</button>
        </div>
      </form>
      <p className="text-sm text-stone-500">Want a fresh start with a different split? <Link href="/app/budget/build?rebuild=1" className="underline">Rebuild my budget</Link>.</p>
    </div>
  );
}

function RowsFor({ parent, rows }: { parent: string; rows: { id: string; name: string; expected: number; period: string }[] }) {
  return (
    <>
      <tr><td colSpan={3} className="pt-4 pb-1 font-semibold text-stone-700">{parent}</td></tr>
      {rows.map(r => (
        <tr key={r.id} className="border-t border-stone-100">
          <td className="py-2 pl-4 pr-3">{r.name}{r.period === "annual" && <span className="ml-2 text-[10px] uppercase tracking-widest text-stone-400">per year</span>}</td>
          <td className="py-2 pr-3"><input name={`e_${r.id}`} type="number" min={0} step="any" defaultValue={r.expected} className="field !py-1.5" /></td>
          <td className="py-2 text-center"><input type="checkbox" name={`del_${r.id}`} aria-label={`Remove ${r.name}`} className="accent-[#b8893a]" /></td>
        </tr>
      ))}
    </>
  );
}
