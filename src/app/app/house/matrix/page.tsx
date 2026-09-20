import Link from "next/link";
import { db } from "@/lib/db";
import { requireMatrixAccess } from "@/lib/entitlements";
import { DEFAULT_CRITERIA, weightedScore } from "@/lib/matrix";
import { addCriterion, addPlace, deleteCriterion, deletePlace, saveMatrix } from "./actions";

// First visit: start from a sensible list of values the user then edits.
async function ensureCriteria(userId: string) {
  if (await db.criterion.count({ where: { userId } })) return;
  await db.criterion.createMany({ data: DEFAULT_CRITERIA.map(([name, weight], sort) => ({ userId, name, weight, sort })) });
}

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

export default async function MatrixPage() {
  const user = await requireMatrixAccess();
  await ensureCriteria(user.id);
  const [criteria, places, scores] = await Promise.all([
    db.criterion.findMany({ where: { userId: user.id }, orderBy: { sort: "asc" } }),
    db.place.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    db.placeScore.findMany({ where: { place: { userId: user.id } } }),
  ]);
  const byPlace = new Map<string, Map<string, number>>();
  for (const s of scores) (byPlace.get(s.placeId) ?? byPlace.set(s.placeId, new Map()).get(s.placeId)!).set(s.criterionId, s.score);
  const ranked = places
    .map(p => ({ ...p, total: weightedScore(criteria, byPlace.get(p.id) ?? new Map()), scored: byPlace.get(p.id)?.size ?? 0 }))
    .sort((a, b) => b.total - a.total);
  const winner = ranked[0]?.scored ? ranked[0] : null;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/app/house" className="text-xs text-stone-400 hover:text-ink">← Get The House</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Decision matrix</h1>
        <p className="text-stone-500 max-w-2xl">Say what you value and how much it matters, add the places you&apos;re considering, and score each one 0–10. The weighted total shows which fits you best. It works for choosing a rental to house hack in, or a home to buy.</p>
      </div>

      {winner && (
        <div className="card p-6 bg-amber-50 border-amber-200 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="label text-gold mb-1">Best fit so far</p><p className="font-serif text-2xl font-bold">{winner.name}</p></div>
          <p className="font-serif text-4xl font-bold">{winner.total.toFixed(0)}<span className="text-lg text-stone-400"> / 100</span></p>
        </div>
      )}

      <form action={saveMatrix} className="card p-6 overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="text-left">
              <th className="pb-3 pr-4 label">What I value</th>
              <th className="pb-3 pr-4 label w-24">Importance<span className="block normal-case tracking-normal font-normal">1–10</span></th>
              {places.map(p => <th key={p.id} className="pb-3 px-2 font-semibold text-center min-w-28">{p.name}{p.monthlyCost != null && <span className="block text-[11px] font-normal text-stone-400">{money(p.monthlyCost)}/mo</span>}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {criteria.map(c => (
              <tr key={c.id}>
                <td className="py-2 pr-4">{c.name}</td>
                <td className="py-2 pr-4"><input type="number" min={1} max={10} name={`w_${c.id}`} defaultValue={c.weight} className="field !py-1.5 w-20" /></td>
                {places.map(p => <td key={p.id} className="py-2 px-2 text-center"><input type="number" min={0} max={10} name={`s_${p.id}_${c.id}`} defaultValue={byPlace.get(p.id)?.get(c.id) ?? ""} className="field !py-1.5 w-20 text-center" /></td>)}
              </tr>
            ))}
          </tbody>
          {places.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-stone-200">
                <td className="pt-4 font-semibold" colSpan={2}>Weighted score (0–100)</td>
                {places.map(p => { const r = ranked.find(x => x.id === p.id)!; return <td key={p.id} className="pt-4 px-2 text-center font-serif text-xl font-bold">{r.total.toFixed(0)}</td>; })}
              </tr>
            </tfoot>
          )}
        </table>
        {places.length === 0 && <p className="text-sm text-stone-500 mt-4">Add your first place below to start scoring.</p>}
        <button className="btn mt-6">Save weights and scores</button>
        <p className="text-xs text-stone-400 mt-3">Blank scores count as 0. Weighted score = each score × its importance, as a share of the best possible.</p>
      </form>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="card p-6">
          <h2 className="font-serif text-xl font-bold mb-3">Add something you value</h2>
          <form action={addCriterion} className="flex gap-2 mb-4">
            <input name="name" placeholder="e.g. Good schools, a yard, quiet street" className="field" />
            <input name="weight" type="number" min={1} max={10} defaultValue={5} className="field !w-20" aria-label="Importance 1 to 10" />
            <button className="btn">Add</button>
          </form>
          <ul className="divide-y divide-stone-100 text-sm">
            {criteria.map(c => (
              <li key={c.id} className="py-2 flex items-center justify-between gap-3">
                <span>{c.name}</span>
                <form action={deleteCriterion}><input type="hidden" name="id" value={c.id} /><button aria-label={`Remove ${c.name}`} className="text-stone-300 hover:text-rose-500 cursor-pointer">✕</button></form>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="font-serif text-xl font-bold mb-3">Add a place</h2>
          <form action={addPlace} className="space-y-2 mb-4">
            <input name="name" placeholder="Name or address" className="field" />
            <div className="flex gap-2">
              <input name="monthlyCost" type="number" step="any" placeholder="Monthly cost ($, optional)" className="field" />
              <input name="price" type="number" step="any" placeholder="Price ($, to plan savings)" className="field" />
              <input name="notes" placeholder="Notes (optional)" className="field" />
            </div>
            <button className="btn">Add place</button>
          </form>
          <ul className="divide-y divide-stone-100 text-sm">
            {places.map(p => (
              <li key={p.id} className="py-2 flex items-center justify-between gap-3">
                <span><span className="font-medium">{p.name}</span>{p.notes && <span className="block text-xs text-stone-400">{p.notes}</span>}</span>
                <form action={deletePlace}><input type="hidden" name="id" value={p.id} /><button aria-label={`Remove ${p.name}`} className="text-stone-300 hover:text-rose-500 cursor-pointer">✕</button></form>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="text-xs text-stone-400">A tool for comparing options, not a recommendation. Tour and inspect before you decide, and confirm rules and costs with licensed professionals.</p>
    </div>
  );
}
