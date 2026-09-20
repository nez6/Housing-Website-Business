"use client";

import { useState } from "react";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

// Personal-finance planner: how long until you can afford the down payment, and what the loan looks like.
export function DownPaymentPlanner({ rate }: { rate: number }) {
  const [v, setV] = useState({ price: 500000, downPct: 20, saved: 40000, monthly: 2500, apy: 4, income: 180000, debts: 600 });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: parseFloat(e.target.value) || 0 });

  const closing = v.price * 0.03;
  const down = v.price * (v.downPct / 100);
  const need = down + closing;
  const gap = Math.max(need - v.saved, 0);
  // Month-by-month growth: existing savings and each deposit earn the account's APY.
  const monthlyGrowth = (1 + v.apy / 100) ** (1 / 12) - 1;
  const MAX_MONTHS = 600;
  let months = 0;
  if (gap > 0) {
    let bal = v.saved;
    while (bal < need && months < MAX_MONTHS) { bal = bal * (1 + monthlyGrowth) + v.monthly; months++; if (v.monthly <= 0 && monthlyGrowth <= 0) { months = Infinity; break; } }
    if (bal < need) months = Infinity;
  }
  const loan = v.price - down;
  const r = rate / 100 / 12;
  const payment = loan > 0 ? (r === 0 ? loan / 360 : (loan * r) / (1 - (1 + r) ** -360)) : 0;
  const monthlyIncome = v.income / 12;
  const front = monthlyIncome ? (payment / monthlyIncome) * 100 : 0;
  const back = monthlyIncome ? ((payment + v.debts) / monthlyIncome) * 100 : 0;
  const ready = new Date(); if (Number.isFinite(months)) ready.setMonth(ready.getMonth() + months);

  const fields: [keyof typeof v, string][] = [
    ["price", "Target home price ($)"], ["downPct", "Down payment (%)"], ["saved", "Saved so far ($)"],
    ["monthly", "Saving per month ($)"], ["apy", "Savings account APY (%)"], ["income", "Annual income ($)"], ["debts", "Monthly debt payments ($)"],
  ];
  const Stat = ({ label, value, note, warn }: { label: string; value: string; note?: string; warn?: boolean }) => (
    <div className="bg-stone-50 rounded-2xl p-4">
      <p className="label mb-1">{label}</p>
      <p className={`font-serif text-2xl font-bold ${warn ? "text-rose-600" : ""}`}>{value}</p>
      {note && <p className="text-[11px] text-stone-400 mt-1">{note}</p>}
    </div>
  );

  return (
    <div className="card p-8">
      <h3 className="font-serif text-2xl font-bold mb-1">Down payment &amp; debt planner</h3>
      <p className="text-sm text-stone-500 mb-6">Uses today&apos;s 30-year mortgage rate ({rate}%). Runs in your browser; nothing is saved.</p>
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {fields.map(([k, label]) => (
          <label key={k} className="block">
            <span className="label block mb-1">{label}</span>
            <input type="number" value={v[k]} onChange={set(k)} className="field" />
          </label>
        ))}
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        <Stat label="Cash needed" value={money(need)} note={`${money(down)} down + ${money(closing)} est. closing (3%)`} />
        <Stat label="Still to save" value={money(gap)} />
        <Stat label="Ready in" value={months === 0 ? "You're ready" : Number.isFinite(months) ? `${(months / 12).toFixed(1)} yrs` : "Set a monthly amount"} note={Number.isFinite(months) && months > 0 ? `${months} months, around ${ready.toLocaleDateString(undefined, { month: "long", year: "numeric" })}, with interest at ${v.apy}% APY` : undefined} />
        <Stat label="Loan amount" value={money(loan)} />
        <Stat label="Est. monthly P&I" value={money(payment)} note="Excludes taxes, insurance and HOA" />
        <Stat label="Debt-to-income" value={`${back.toFixed(0)}%`} warn={back > 36} note={`Housing ${front.toFixed(0)}% of income. Lenders often look for ≤28% / ≤36%`} />
      </div>
    </div>
  );
}
