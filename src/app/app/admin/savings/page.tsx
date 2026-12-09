import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { STALE_DAYS, isStale } from "@/lib/savings";
import { confirmAccount, deleteAccount, saveAccount, toggleAccount } from "../actions";

type Acc = Awaited<ReturnType<typeof db.savingsAccountOption.findMany>>[number];

export default async function AdminSavingsPage({ searchParams }: { searchParams: Promise<{ edit?: string; error?: string }> }) {
  await requireAdmin();
  const { edit, error } = await searchParams;
  const accounts = await db.savingsAccountOption.findMany({ orderBy: [{ active: "desc" }, { apy: "desc" }] });
  const editing = accounts.find(a => a.id === edit) ?? null;
  const stale = accounts.filter(a => a.active && isStale(a.checkedOn));

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <Link href="/app/admin" className="text-xs text-stone-400 hover:text-ink">← Payments</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Savings accounts</h1>
        <p className="text-stone-500 max-w-2xl">The high-yield accounts customers see in the savings finder. Rates change often: check each bank&apos;s own page, then click <b>Still correct</b> or edit the rate. Anything older than {STALE_DAYS} days is flagged to customers.</p>
      </div>
      {stale.length > 0 && <p className="card p-4 text-sm bg-amber-50 border-amber-200 text-amber-900">{stale.length} account{stale.length === 1 ? "" : "s"} need a rate check: {stale.map(a => a.bank).join(", ")}.</p>}
      {error && <p className="card p-4 text-sm bg-rose-50 border-rose-200 text-rose-800">Add a bank name, an https:// link, and an APY between 0 and 25.</p>}

      <AccountForm a={editing} />

      <section className="card p-6 md:p-8">
        {accounts.length === 0 ? <p className="text-sm text-stone-500">No accounts yet. Add the first one above.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead><tr className="text-left label"><th className="pb-3 pr-3">Bank</th><th className="pb-3 pr-3 text-right">APY</th><th className="pb-3 pr-3 text-right">To open</th><th className="pb-3 pr-3 text-right">Fee</th><th className="pb-3 pr-3">Insured</th><th className="pb-3 pr-3">Checked</th><th className="pb-3" /></tr></thead>
              <tbody className="divide-y divide-stone-100">
                {accounts.map(a => (
                  <tr key={a.id} className={a.active ? "" : "opacity-50"}>
                    <td className="py-3 pr-3"><a href={a.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline decoration-dotted">{a.bank}</a>{a.account && <span className="block text-xs text-stone-400">{a.account}</span>}</td>
                    <td className="py-3 pr-3 text-right font-semibold">{a.apy.toFixed(2)}%</td>
                    <td className="py-3 pr-3 text-right">${a.minDeposit.toLocaleString()}</td>
                    <td className="py-3 pr-3 text-right">{a.monthlyFee ? `$${a.monthlyFee}/mo` : "None"}</td>
                    <td className="py-3 pr-3">{a.insured}</td>
                    <td className={`py-3 pr-3 whitespace-nowrap ${isStale(a.checkedOn) ? "text-amber-700 font-semibold" : ""}`}>{a.checkedOn}</td>
                    <td className="py-3">
                      <div className="flex gap-1 justify-end flex-wrap">
                        <form action={confirmAccount}><input type="hidden" name="id" value={a.id} /><button className="btn-ghost !py-1 !px-2 text-xs !border !border-stone-200">Still correct</button></form>
                        <Link href={`/app/admin/savings?edit=${a.id}`} className="btn-ghost !py-1 !px-2 text-xs">Edit</Link>
                        <form action={toggleAccount}><input type="hidden" name="id" value={a.id} /><button className="btn-ghost !py-1 !px-2 text-xs">{a.active ? "Hide" : "Show"}</button></form>
                        <form action={deleteAccount}><input type="hidden" name="id" value={a.id} /><button aria-label={`Delete ${a.bank}`} className="btn-ghost !py-1 !px-2 text-xs text-rose-500">✕</button></form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function AccountForm({ a }: { a: Acc | null }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={saveAccount} className="card p-6 md:p-8 space-y-4">
      <h2 className="font-serif text-xl font-bold">{a ? `Edit ${a.bank}` : "Add an account"}</h2>
      {a && <input type="hidden" name="id" value={a.id} />}
      <div className="grid md:grid-cols-3 gap-3">
        <label className="block"><span className="label block mb-1">Bank</span><input name="bank" required defaultValue={a?.bank} className="field" /></label>
        <label className="block"><span className="label block mb-1">Account name (optional)</span><input name="account" defaultValue={a?.account ?? ""} className="field" /></label>
        <label className="block"><span className="label block mb-1">APY %</span><input name="apy" type="number" step="0.01" min="0.01" max="25" required defaultValue={a?.apy} className="field" /></label>
        <label className="block"><span className="label block mb-1">Minimum to open ($)</span><input name="minDeposit" type="number" step="any" min="0" defaultValue={a?.minDeposit ?? 0} className="field" /></label>
        <label className="block"><span className="label block mb-1">Balance needed for that APY ($)</span><input name="minBalanceForApy" type="number" step="any" min="0" defaultValue={a?.minBalanceForApy ?? 0} className="field" /></label>
        <label className="block"><span className="label block mb-1">Monthly fee ($)</span><input name="monthlyFee" type="number" step="any" min="0" defaultValue={a?.monthlyFee ?? 0} className="field" /></label>
        <label className="block"><span className="label block mb-1">Insured by</span><select name="insured" defaultValue={a?.insured ?? "FDIC"} className="field"><option>FDIC</option><option>NCUA</option><option value="none">Not insured</option></select></label>
        <label className="block md:col-span-2"><span className="label block mb-1">Link to the account page (https://)</span><input name="url" type="url" required defaultValue={a?.url} className="field" /></label>
        <label className="block"><span className="label block mb-1">Rate checked on</span><input name="checkedOn" type="date" defaultValue={a?.checkedOn ?? today} className="field" /></label>
        <label className="block md:col-span-2"><span className="label block mb-1">Notes for customers (optional)</span><input name="notes" maxLength={300} defaultValue={a?.notes ?? ""} placeholder="e.g. Rate is promotional for 3 months" className="field" /></label>
      </div>
      <div className="flex gap-2"><button className="btn-gold">{a ? "Save changes" : "Add account"}</button>{a && <Link href="/app/admin/savings" className="btn-ghost">Cancel</Link>}</div>
    </form>
  );
}
