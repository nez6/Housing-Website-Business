import Link from "next/link";
import { db } from "@/lib/db";
import { requireMoney } from "@/lib/entitlements";
import { lifePnl, monthlyTrend, netWorth, nextSteps, type PnlLine } from "@/lib/money";
import { plaidConfigured, plaidEnv, syncConnection } from "@/lib/plaid";
import { PlaidLinkButton } from "@/components/money/PlaidLinkButton";
import { TrendChart } from "@/components/money/TrendChart";
import { disconnect, setBalance, syncNow, toggleHidden, uploadCsv } from "./actions";

const money = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString()}`;
const STALE_MS = 12 * 60 * 60 * 1000;
const LEVEL = { urgent: ["Do now", "bg-rose-50 text-rose-800"], soon: ["This month", "bg-amber-50 text-amber-800"], idea: ["Worth doing", "bg-emerald-50 text-emerald-800"] } as const;

export default async function MoneyPage({ searchParams }: { searchParams: Promise<{ year?: string; month?: string; msg?: string }> }) {
  const user = await requireMoney();
  const q = await searchParams;
  const now = new Date();
  const year = Number(q.year) || now.getFullYear();
  const month = /^(0[1-9]|1[0-2])$/.test(q.month ?? "") ? q.month! : "";
  const prefix = month ? `${year}-${month}` : String(year);

  // Keep Plaid data fresh without a cron job: sync on visit when a connection is older than 12 hours.
  const stale = await db.bankConnection.findMany({ where: { userId: user.id, provider: "plaid", status: "ok", OR: [{ lastSyncedAt: null }, { lastSyncedAt: { lt: new Date(Date.now() - STALE_MS) } }] } });
  for (const c of stale) await syncConnection(c.id);

  const [pnl, trend, nw, steps, connections, toReview] = await Promise.all([
    lifePnl(user.id, prefix), monthlyTrend(user.id, year), netWorth(user.id), nextSteps(user.id),
    db.bankConnection.findMany({ where: { userId: user.id }, include: { accounts: true }, orderBy: { createdAt: "asc" } }),
    db.bankTransaction.count({ where: { userId: user.id, kind: null } }),
  ]);
  const years = [now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2];
  const period = month ? new Date(`${prefix}-01T12:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" }) : `${year}${year === now.getFullYear() ? " so far" : ""}`;

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-2">Money &amp; taxes</h1>
          <p className="text-stone-500">Your bank accounts, a P&amp;L for your whole life, your tax estimate and what to do next.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/app/money/transactions" className="btn">{toReview ? `Review ${toReview}` : "Transactions"}</Link>
          <Link href="/app/money/tax" className="btn-gold">Tax estimate</Link>
        </div>
      </div>

      {q.msg && <p className="card px-6 py-4 text-sm">{q.msg}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          ["Net worth (linked accounts)", money(nw.net), `${money(nw.assets)} assets − ${money(nw.liabilities)} debts`],
          [`Income, ${period}`, money(pnl.totalIncome), "After payroll taxes"],
          [`Spending, ${period}`, money(pnl.totalExpenses), "Personal, home, business, taxes"],
          ["Savings rate", `${(pnl.savingsRate * 100).toFixed(0)}%`, `${money(pnl.net)} kept`],
        ].map(([l, v, n]) => (
          <div key={l} className="card p-6"><p className="label mb-2">{l}</p><p className="font-serif text-2xl font-bold">{v}</p><p className="text-[11px] text-stone-400 mt-1">{n}</p></div>
        ))}
      </div>

      <section className="card p-6 md:p-8">
        <h2 className="font-serif text-2xl font-bold mb-1">Next steps</h2>
        <p className="text-sm text-stone-500 mb-5">Worked out from your accounts, budget, rentals and taxes. Most important first.</p>
        {steps.length === 0 ? <p className="text-sm text-stone-400">Nothing pressing. Nice.</p> : (
          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-4 items-start">
                <span className={`label !text-[10px] rounded-full px-2.5 py-1 whitespace-nowrap ${LEVEL[s.level][1]}`}>{LEVEL[s.level][0]}</span>
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{s.href ? <Link href={s.href} className="hover:underline">{s.title}</Link> : s.title}</p>
                  <p className="text-xs text-stone-500">{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="card p-6 md:p-8">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div><h2 className="font-serif text-2xl font-bold">Life P&amp;L</h2><p className="text-sm text-stone-500">{period}. Built from confirmed transactions plus anything you entered by hand.</p></div>
          <form method="get" className="flex gap-2">
            <select name="year" defaultValue={year} className="field !py-2 !w-auto">{years.map(y => <option key={y}>{y}</option>)}</select>
            <select name="month" defaultValue={month} className="field !py-2 !w-auto">
              <option value="">Full year</option>
              {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map(m => <option key={m} value={m}>{new Date(`2000-${m}-01T12:00:00`).toLocaleString("en-US", { month: "short" })}</option>)}
            </select>
            <button className="btn !py-2">Show</button>
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <tbody>
              <Section title="Income" rows={pnl.income} total={pnl.totalIncome} color="text-emerald-600" />
              <Section title="Expenses" rows={pnl.expenses} total={pnl.totalExpenses} color="text-rose-600" />
              <tr className="border-t-2 border-ink"><td className="py-3 font-serif text-lg font-bold">Net income</td><td className={`py-3 text-right font-serif text-lg font-bold ${pnl.net < 0 ? "text-rose-600" : ""}`}>{money(pnl.net)}</td></tr>
              <tr><td colSpan={2} className="pt-6 pb-2 label">Where the money you kept went</td></tr>
              {pnl.savings.map(s => <tr key={s.label}><td className="py-1 pl-4 text-stone-600">{s.label}</td><td className="py-1 text-right">{money(s.amount)}</td></tr>)}
              {pnl.capital > 0 && <tr><td className="py-1 pl-4 text-stone-600">Property improvements (added to basis)</td><td className="py-1 text-right">{money(pnl.capital)}</td></tr>}
              <tr><td className="py-1 pl-4 text-stone-600">Stayed in checking / unaccounted</td><td className="py-1 text-right">{money(pnl.leftInChecking)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-6 md:p-8">
        <h2 className="font-serif text-xl font-bold mb-4">{year} month by month</h2>
        <TrendChart data={trend} />
      </section>

      <section id="accounts" className="card p-6 md:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-serif text-2xl font-bold">Accounts</h2>
            <p className="text-sm text-stone-500">
              {plaidConfigured() ? `Plaid ${plaidEnv()}${plaidEnv() === "sandbox" ? ": test banks only (user_good / pass_good)" : ": your real banks"}.` : "Plaid isn't configured yet. Use CSV upload, or add Plaid keys to .env."}
            </p>
          </div>
          <div className="flex gap-2 items-start">
            {connections.some(c => c.provider === "plaid") && <form action={syncNow}><button className="btn-ghost !border !border-stone-200">Sync now</button></form>}
            <PlaidLinkButton />
          </div>
        </div>

        {connections.map(c => (
          <div key={c.id} className="rounded-2xl border border-stone-200 p-4">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
              <p className="font-semibold">{c.institution} <span className="text-xs font-normal text-stone-400">· {c.provider === "plaid" ? "Plaid" : "CSV"}{c.lastSyncedAt ? ` · updated ${c.lastSyncedAt.toLocaleString()}` : ""}</span></p>
              <form action={disconnect}><input type="hidden" name="id" value={c.id} /><button className="text-xs text-stone-400 hover:text-rose-600 cursor-pointer">Disconnect and delete its transactions</button></form>
            </div>
            {c.status !== "ok" && <p className="text-xs text-rose-600 mb-2">{c.error}</p>}
            <ul className="divide-y divide-stone-100">
              {c.accounts.map(a => (
                <li key={a.id} className={`flex items-center justify-between gap-3 py-2 text-sm ${a.hidden ? "opacity-50" : ""}`}>
                  <span>{a.name}{a.mask ? ` ••${a.mask}` : ""} <span className="text-[11px] text-stone-400">{a.subtype ?? a.type}</span></span>
                  <span className="flex items-center gap-3">
                    {c.provider === "csv" ? (
                      <form action={setBalance} className="flex items-center gap-1"><input type="hidden" name="id" value={a.id} /><input name="balance" type="number" step="0.01" defaultValue={a.currentBalance ?? ""} placeholder="Balance" className="field !py-1 !w-28 text-xs" /><button className="text-xs text-stone-500 cursor-pointer">Set</button></form>
                    ) : <span className="font-semibold">{a.currentBalance == null ? "—" : money(a.currentBalance)}</span>}
                    <form action={toggleHidden}><input type="hidden" name="id" value={a.id} /><button className="text-xs text-stone-400 cursor-pointer">{a.hidden ? "Show" : "Hide"}</button></form>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <form action={uploadCsv} className="rounded-2xl bg-stone-50 p-5 grid md:grid-cols-[1fr_1fr_150px_1fr_auto] gap-3 items-end">
          <label><span className="label block mb-1">CSV statement</span><input type="file" name="file" accept=".csv,text/csv" required className="text-xs" /></label>
          <label><span className="label block mb-1">Account name</span><input name="account" required placeholder="e.g. Chase Sapphire" className="field" /></label>
          <label><span className="label block mb-1">Type</span><select name="type" className="field"><option value="depository">Checking/savings</option><option value="credit">Credit card</option><option value="loan">Loan</option><option value="investment">Investment</option></select></label>
          <label><span className="label block mb-1">Amounts in the file</span><select name="sign" className="field"><option value="normal">Negative = money out</option><option value="flip">Positive = charge (most cards)</option></select></label>
          <button className="btn">Import</button>
        </form>
      </section>
    </div>
  );
}

function Section({ title, rows, total, color }: { title: string; rows: PnlLine[]; total: number; color: string }) {
  return (
    <>
      <tr className="bg-stone-50"><td className="py-2 px-3 font-serif text-lg font-bold">{title}</td><td className={`py-2 px-3 text-right font-bold ${color}`}>{money(total)}</td></tr>
      {rows.length === 0 && <tr><td colSpan={2} className="py-2 pl-6 text-stone-400">Nothing yet</td></tr>}
      {rows.map(r => (
        <RowGroup key={r.label} r={r} />
      ))}
    </>
  );
}

function RowGroup({ r }: { r: PnlLine }) {
  return (
    <>
      <tr className="border-t border-stone-100"><td className="py-2 pl-6 font-semibold">{r.href ? <Link href={r.href} className="hover:underline">{r.label}</Link> : r.label}</td><td className="py-2 pr-3 text-right font-semibold">{money(r.amount)}</td></tr>
      {r.children?.map(c => <tr key={c.label}><td className="py-0.5 pl-10 text-stone-500">{c.label}</td><td className="py-0.5 pr-3 text-right text-stone-500">{money(c.amount)}</td></tr>)}
    </>
  );
}
