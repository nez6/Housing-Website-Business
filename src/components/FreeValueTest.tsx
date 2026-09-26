"use client";

import { useState } from "react";
import { DEFAULT_CRITERIA, weightedScore } from "@/lib/matrix";
import { CREDIT_BANDS, DOWN_BANDS, STATUS_COPY, estimateRate, type CreditBand } from "@/lib/rate-estimate";
import { GOV_DISCLAIMER, GOV_PROGRAMS } from "@/lib/gov-programs";
import { hudStateAssistanceUrl } from "@/lib/hud";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const STATUS_DOT: Record<string, string> = { green: "bg-emerald-500", yellow: "bg-amber-500", red: "bg-rose-500" };
const STATUS_TEXT: Record<string, string> = { green: "text-emerald-700", yellow: "text-amber-700", red: "text-rose-600" };

// Step 1 of both paths: a taste of the full decision matrix, then a mortgage-rate readiness check.
// Both run in the browser only. Nothing is saved unless the person creates an account.
export type StateIncome = { stateAbbr: string; stateName: string; medianFamilyIncome: number } | null;

export function FreeValueTest({ rate, states, income }: { rate: number; states: [string, string][]; income: Record<string, StateIncome> }) {
  // Quick score matrix: 4 criteria, 2 homes. The full version (unlimited criteria and homes) is in the app.
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA.slice(0, 4).map(([name, weight], i) => ({ id: `c${i}`, name, weight })));
  const [homes, setHomes] = useState([{ id: "a", name: "Home A" }, { id: "b", name: "Home B" }]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const setScore = (h: string, c: string, v: string) => setScores(s => ({ ...s, [`${h}_${c}`]: Math.min(Math.max(parseInt(v) || 0, 0), 10) }));
  const totals = homes.map(h => ({ h, total: weightedScore(criteria, new Map(criteria.map(c => [c.id, scores[`${h.id}_${c.id}`] ?? 0]))) }));
  const winner = totals.some(t => t.total > 0) ? totals.reduce((a, b) => (b.total > a.total ? b : a)) : null;

  // Rate readiness check.
  const [r, setR] = useState({ credit: "700" as CreditBand, downPct: 10, monthlyDebts: 500, grossMonthlyIncome: 6000 });
  const est = estimateRate({ base: rate, ...r });
  const matched = GOV_PROGRAMS.filter(p => p.matches(r));

  const [stateCode, setStateCode] = useState(states[0]?.[0] ?? "");
  const stateName = states.find(([c]) => c === stateCode)?.[1] ?? "";
  const stateIncome = income[stateCode] ?? null;
  const amiPct = stateIncome && r.grossMonthlyIncome > 0 ? ((r.grossMonthlyIncome * 12) / stateIncome.medianFamilyIncome) * 100 : null;

  return (
    <div className="space-y-8">
      <div className="card p-8">
        <p className="label text-gold mb-1">Part 1 · Quick score matrix</p>
        <h3 className="font-serif text-2xl font-bold mb-1">What do you value, and which home fits?</h3>
        <p className="text-sm text-stone-500 mb-6">Set how much each thing matters (1–10), then score two homes on each. Runs in your browser; nothing is saved. The full version, with unlimited criteria and homes, is in the app.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead><tr className="text-left"><th className="pb-3 pr-4 label">What matters</th><th className="pb-3 pr-4 label w-24">Weight</th>{homes.map(h => <th key={h.id} className="pb-3 px-2 font-semibold text-center min-w-24">{h.name}</th>)}</tr></thead>
            <tbody className="divide-y divide-stone-100">
              {criteria.map(c => (
                <tr key={c.id}>
                  <td className="py-2 pr-4">{c.name}</td>
                  <td className="py-2 pr-4"><input type="number" min={1} max={10} value={c.weight} onChange={e => setCriteria(cs => cs.map(x => x.id === c.id ? { ...x, weight: Math.min(Math.max(parseInt(e.target.value) || 1, 1), 10) } : x))} className="field !py-1.5 w-16" /></td>
                  {homes.map(h => <td key={h.id} className="py-2 px-2 text-center"><input type="number" min={0} max={10} value={scores[`${h.id}_${c.id}`] ?? ""} onChange={e => setScore(h.id, c.id, e.target.value)} className="field !py-1.5 w-16 text-center" /></td>)}
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="border-t-2 border-stone-200"><td className="pt-4 font-semibold" colSpan={2}>Weighted score (0–100)</td>{totals.map(({ h, total }) => <td key={h.id} className="pt-4 px-2 text-center font-serif text-xl font-bold">{total.toFixed(0)}</td>)}</tr></tfoot>
          </table>
        </div>
        {winner && winner.total > 0 && <p className="text-sm text-stone-600 mt-4">Best fit so far: <b>{winner.h.name}</b>.</p>}
      </div>

      <div className="card p-8">
        <p className="label text-gold mb-1">Part 2 · What a bank would likely estimate</p>
        <h3 className="font-serif text-2xl font-bold mb-1">Where does your rate likely land?</h3>
        <p className="text-sm text-stone-500 mb-6">Today&apos;s average 30-year rate is {rate}%. Lenders price above or below that based on your credit, down payment and debt. This is an estimate, not a quote: get real quotes from at least three lenders.</p>
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <label className="block"><span className="label block mb-1">Credit score</span><select value={r.credit} onChange={e => setR({ ...r, credit: e.target.value as CreditBand })} className="field">{CREDIT_BANDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="block"><span className="label block mb-1">Down payment</span><select value={r.downPct} onChange={e => setR({ ...r, downPct: parseFloat(e.target.value) })} className="field">{DOWN_BANDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="block"><span className="label block mb-1">Monthly debt payments ($)</span><input type="number" min={0} value={r.monthlyDebts} onChange={e => setR({ ...r, monthlyDebts: parseFloat(e.target.value) || 0 })} className="field" /></label>
          <label className="block"><span className="label block mb-1">Gross monthly income ($)</span><input type="number" min={0} value={r.grossMonthlyIncome} onChange={e => setR({ ...r, grossMonthlyIncome: parseFloat(e.target.value) || 0 })} className="field" /></label>
        </div>
        <div className="rounded-2xl bg-stone-50 p-6">
          <div className="flex items-center gap-3 mb-2"><span className={`w-3 h-3 rounded-full ${STATUS_DOT[est.status]}`} /><p className={`font-serif text-xl font-bold ${STATUS_TEXT[est.status]}`}>{STATUS_COPY[est.status].label}</p></div>
          <p className="text-sm text-stone-600 mb-3">{STATUS_COPY[est.status].detail}</p>
          <p className="font-serif text-3xl font-bold mb-1">{est.low.toFixed(2)}%–{est.high.toFixed(2)}%<span className="text-sm font-sans font-normal text-stone-400"> estimated range</span></p>
          {est.dti != null && <p className="text-xs text-stone-400 mb-3">Debt-to-income: {est.dti.toFixed(0)}%</p>}
          <ul className="space-y-1.5 text-sm text-stone-700">{est.reasons.map(x => <li key={x} className="flex gap-2"><span className="text-gold">·</span>{x}</li>)}</ul>
        </div>
        <p className="text-xs text-stone-400 mt-4 leading-relaxed">Educational estimate only. It is not a rate quote, a pre-approval, a commitment to lend or a guarantee of any rate or terms. Real pricing depends on the lender, the loan program, points, the property and full underwriting. This is not financial or mortgage advice.</p>
      </div>

      <div className="card p-8">
        <p className="label text-gold mb-1">Part 3 · Government programs that could help</p>
        <h3 className="font-serif text-2xl font-bold mb-1">Support you may be able to use</h3>
        <p className="text-sm text-stone-500 mb-6">Based on your credit and down payment above, here&apos;s where to look. These are general federal programs; your state and city likely have their own down payment assistance too.</p>
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {GOV_PROGRAMS.map(p => (
            <div key={p.key} className={`rounded-2xl border p-5 ${matched.includes(p) ? "border-gold bg-amber-50/40" : "border-stone-200"}`}>
              <div className="flex items-center gap-2 mb-1"><p className="font-serif text-lg font-bold">{p.name}</p>{matched.includes(p) && <span className="text-[10px] font-bold uppercase tracking-widest text-gold">Worth a look</span>}</div>
              <p className="text-xs text-stone-400 mb-2">{p.backer}</p>
              <p className="text-sm text-stone-700 mb-1"><b>{p.minDown}</b> down · credit {p.minCredit}</p>
              <p className="text-sm text-stone-500 mb-2">{p.who}</p>
              <p className="text-xs text-stone-400 mb-3">{p.note}</p>
              <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-gold">Official source ↗</a>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-stone-50 p-5">
          <p className="label mb-2">Local down payment assistance (government data)</p>
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <select value={stateCode} onChange={e => setStateCode(e.target.value)} className="field !w-auto">{states.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
            <a href={hudStateAssistanceUrl(stateName)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-gold">See {stateName}&apos;s programs on HUD.gov ↗</a>
          </div>
          {stateIncome ? (
            <p className="text-sm text-stone-600">{stateName}&apos;s average area median income (HUD data) is about {money(stateIncome.medianFamilyIncome)}. Your household income looks like about {amiPct?.toFixed(0)}% of that. Many local down payment assistance programs cap eligibility around 80-120% of the area median income for your specific county, so check the link above.</p>
          ) : (
            <p className="text-sm text-stone-500">Live HUD income-limit data isn&apos;t connected yet. Use the HUD.gov link above to find {stateName || "your state"}&apos;s down payment assistance programs directly.</p>
          )}
        </div>
        <p className="text-xs text-stone-400 mt-4 leading-relaxed">{GOV_DISCLAIMER}</p>
      </div>
    </div>
  );
}
