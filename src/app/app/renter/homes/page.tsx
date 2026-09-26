import Link from "next/link";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/entitlements";
import { getSeries, latest } from "@/lib/fred";
import { ASSUMPTIONS, dti, houseCosts, monthsToReach } from "@/lib/readiness";
import { weightedScore } from "@/lib/matrix";
import { STATES } from "@/lib/markets";
import { addHome, deleteHome, setHomeStatus } from "./actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const STATUS: [string, string][] = [["dreaming", "Dreaming"], ["touring", "Touring"], ["offer", "Offer made"], ["passed", "Passed"]];
const when = (m: number) => { if (!Number.isFinite(m)) return "Not on track"; if (m === 0) return "Ready now"; const d = new Date(); d.setMonth(d.getMonth() + m); return d.toLocaleDateString(undefined, { month: "short", year: "numeric" }); };

export default async function GoalHomesPage() {
  const user = await requireRenter();
  const [profile, homes, criteria, scores, mortgage] = await Promise.all([
    db.budgetProfile.findUnique({ where: { userId: user.id } }),
    db.place.findMany({ where: { userId: user.id, price: { not: null } }, orderBy: { price: "asc" } }),
    db.criterion.findMany({ where: { userId: user.id } }),
    db.placeScore.findMany({ where: { place: { userId: user.id } } }),
    getSeries("MORTGAGE30US"),
  ]);
  const rate = Math.round((latest(mortgage)?.value ?? 7) * 100) / 100;
  const downPct = profile?.downPct ?? 5;
  const monthlySave = profile ? profile.monthlyIncome * (profile.savePct / 100) : 0;
  const apy = profile?.hasHysa ? ASSUMPTIONS.hysaApy : ASSUMPTIONS.regularApy;
  const byPlace = new Map<string, Map<string, number>>();
  for (const s of scores) (byPlace.get(s.placeId) ?? byPlace.set(s.placeId, new Map()).get(s.placeId)!).set(s.criterionId, s.score);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <Link href="/app/renter" className="text-xs text-stone-400 hover:text-ink">← Renter to Homeowner</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Goal homes</h1>
        <p className="text-stone-500 max-w-2xl">Build the list of homes you&apos;re aiming for. Each shows what it takes to get there, using today&apos;s {rate}% mortgage rate and the plan you set in your budget.</p>
        {!profile && <p className="card p-4 text-sm bg-amber-50 border-amber-200 text-amber-900 mt-4">Set up your <Link href="/app/budget/plan" className="underline font-semibold">budget plan</Link> to see your ready date and debt-to-income for each home.</p>}
      </div>

      <form action={addHome} className="card p-6 space-y-3">
        <h2 className="font-serif text-xl font-bold">Add a goal home</h2>
        <div className="grid md:grid-cols-[1fr_1fr_140px_100px_100px] gap-3">
          <input name="name" required maxLength={120} placeholder="Name, e.g. Maple St townhome" className="field" />
          <input name="area" maxLength={120} placeholder="Neighborhood or city" className="field" />
          <input name="price" type="number" min={1} step="any" required placeholder="Price ($)" className="field" />
          <input name="bedrooms" type="number" min={0} placeholder="Beds" className="field" />
          <input name="baths" type="number" min={0} step="0.5" placeholder="Baths" className="field" />
        </div>
        <div className="grid md:grid-cols-[1fr_100px_1fr] gap-3">
          <input name="city" maxLength={80} placeholder="City (for weather and crime data)" className="field" />
          <select name="state" defaultValue="" className="field"><option value="">State</option>{STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
          <input name="features" maxLength={300} placeholder="Key features: fireplace, backyard, home office, garage..." className="field" />
        </div>
        <div className="grid md:grid-cols-[1fr_1fr_auto] gap-3">
          <input name="url" type="url" placeholder="Listing link (optional)" className="field" />
          <input name="notes" maxLength={300} placeholder="Notes: rooms to rent out, must-haves..." className="field" />
          <button className="btn">Add home</button>
        </div>
      </form>

      {homes.length === 0 ? <p className="text-stone-500 text-sm">No goal homes yet. Add one to see what it takes.</p> : (
        <div className="grid md:grid-cols-2 gap-6">
          {homes.map(h => {
            const c = houseCosts(h.price!, downPct, rate);
            const months = profile ? monthsToReach(c.cashNeeded, profile.currentSavings, monthlySave, apy) : Infinity;
            const d = profile ? dti(c.monthly, profile.monthlyDebts, profile.annualGross) : null;
            const sc = byPlace.get(h.id);
            const score = criteria.length && sc?.size ? weightedScore(criteria, sc) : null;
            return (
              <article key={h.id} className={`card p-6 ${h.status === "passed" ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-serif text-xl font-bold truncate">{h.name}</h3>
                    <p className="text-xs text-stone-400">{[h.area, h.bedrooms != null ? `${h.bedrooms} bd` : null, h.baths != null ? `${h.baths} ba` : null].filter(Boolean).join(" · ") || "Details not added"}</p>
                  </div>
                  <p className="font-serif text-2xl font-bold shrink-0">{money(h.price!)}</p>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm mb-4">
                  <div><dt className="label">Cash needed</dt><dd className="font-semibold">{money(c.cashNeeded)}</dd><dd className="text-[11px] text-stone-400">{downPct}% down + closing + reserves</dd></div>
                  <div><dt className="label">Monthly cost</dt><dd className="font-semibold">{money(c.monthly)}</dd><dd className="text-[11px] text-stone-400">before rent from roommates</dd></div>
                  <div><dt className="label">Ready by</dt><dd className="font-semibold">{profile ? when(months) : "Set your plan"}</dd></div>
                  <div><dt className="label">Debt-to-income</dt><dd className={`font-semibold ${d ? (d.ok ? "text-emerald-600" : "text-rose-500") : ""}`}>{d ? `${d.total.toFixed(0)}%` : "Add your salary"}</dd></div>
                </dl>
                {score != null && <p className="text-xs text-stone-500 mb-3">Decision matrix score: <b>{score.toFixed(0)} / 100</b></p>}
                {h.notes && <p className="text-sm text-stone-600 mb-3">{h.notes}</p>}
                <div className="flex items-center gap-3 flex-wrap">
                  <form action={setHomeStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={h.id} />
                    <select name="status" defaultValue={h.status} className="text-xs px-2 py-1.5 rounded-lg bg-stone-50 border border-stone-200">{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                    <button className="btn-ghost !py-1 !px-2 text-xs">Set</button>
                  </form>
                  {h.state && <Link href={`/app/renter/homes/${h.id}`} className="text-xs font-semibold text-gold">Insurance, crime, weather & story →</Link>}
                  {h.url && <a href={h.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-gold">Listing ↗</a>}
                  <form action={deleteHome} className="ml-auto"><input type="hidden" name="id" value={h.id} /><button aria-label={`Remove ${h.name}`} className="text-stone-300 hover:text-rose-500 text-sm cursor-pointer">✕</button></form>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="text-xs text-stone-400 leading-relaxed">Estimates. Score homes against what you value in the <Link href="/app/house/matrix" className="underline">decision matrix</Link>, and change your down payment and savings percent in your <Link href="/app/budget/plan" className="underline">plan</Link>. Removing a home here removes it from the matrix.</p>
    </div>
  );
}
