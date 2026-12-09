"use client";

import { useState } from "react";

type Opt = { key: string; label: string };
type Init = { kind?: string | null; category?: string | null; schedE?: string | null; use?: string | null; propertyId?: string | null; deduction?: string | null };

// One review row. Fields shown depend on the kind, so the form stays small.
export function TxnRow({ id, date, name, amount, account, init, suggested, kinds, schedE, uses, properties, schedC, categories, action }: {
  id: string; date: string; name: string; amount: number; account: string; init: Init; suggested: boolean;
  kinds: Opt[]; schedE: Opt[]; uses: Opt[]; properties: Opt[]; schedC: string[]; categories: string[];
  action: (f: FormData) => Promise<void>;
}) {
  const [kind, setKind] = useState(init.kind ?? "expense");
  const [makeRule, setMakeRule] = useState(false);
  const rental = kind === "rent_income" || kind === "rental_expense";
  const ruleDefault = name.replace(/[#*]?\d{3,}.*$/, "").replace(/\s+/g, " ").trim().slice(0, 40);

  return (
    <form action={action} className="grid gap-2 py-3 border-b border-stone-100 md:grid-cols-[92px_1fr_110px] items-start">
      <input type="hidden" name="id" value={id} />
      <p className="text-xs text-stone-400 pt-2">{date}</p>
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-semibold truncate" title={name}>{name} <span className="text-[11px] font-normal text-stone-400">· {account}{suggested ? " · suggested" : ""}</span></p>
        <div className="flex flex-wrap gap-2">
          <select name="kind" value={kind} onChange={e => setKind(e.target.value)} className="field !py-1.5 !w-auto">
            {kinds.map(k => <option key={k.key} value={k.key}>{k.label}</option>)}
          </select>
          {(kind === "expense" || kind === "income" || kind === "savings") && (
            <>
              <input name="category" list="money-cats" defaultValue={init.category ?? ""} placeholder="Budget category" className="field !py-1.5 !w-48" />
              {kind === "expense" && (
                <select name="deduction" defaultValue={init.deduction ?? ""} className="field !py-1.5 !w-auto">
                  <option value="">Not tax deductible</option><option value="charity">Charitable gift</option><option value="medical">Medical expense</option>
                </select>
              )}
            </>
          )}
          {(kind === "biz_income" || kind === "biz_expense") && (
            <select name="category" defaultValue={init.category ?? ""} className="field !py-1.5 !w-auto">
              <option value="">{kind === "biz_income" ? "Gross receipts" : "Schedule C line…"}</option>
              {kind === "biz_expense" && schedC.map(c => <option key={c}>{c}</option>)}
            </select>
          )}
          {rental && (
            <select name="propertyId" defaultValue={init.propertyId ?? ""} required className="field !py-1.5 !w-auto">
              <option value="" disabled>{properties.length ? "Which property?" : "Add a property first"}</option>
              {properties.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
          )}
          {kind === "rental_expense" && (
            <>
              <select name="schedE" defaultValue={init.schedE ?? "repairs"} className="field !py-1.5 !w-auto">{schedE.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
              <select name="use" defaultValue={init.use ?? "shared"} className="field !py-1.5 !w-auto">{uses.map(u => <option key={u.key} value={u.key}>{u.label}</option>)}</select>
            </>
          )}
        </div>
        <label className="flex items-center gap-2 text-xs text-stone-500">
          <input type="checkbox" checked={makeRule} onChange={e => setMakeRule(e.target.checked)} /> Always do this when the description contains
          {makeRule && <input name="rule" defaultValue={ruleDefault} className="field !py-1 !w-48 text-xs" />}
        </label>
        <datalist id="money-cats">{categories.map(c => <option key={c} value={c} />)}</datalist>
      </div>
      <div className="flex md:flex-col items-end gap-2">
        <p className={`text-sm font-bold ${amount > 0 ? "text-emerald-600" : "text-ink"}`}>{amount > 0 ? "+" : "-"}${Math.abs(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
        <button className="btn !py-1.5 !px-4 text-xs">Save</button>
      </div>
    </form>
  );
}
