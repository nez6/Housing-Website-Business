import Link from "next/link";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { CATEGORIES, USES } from "@/lib/tax";
import { addExpense, addIncome, deleteExpense, deleteIncome, saveProperty } from "./actions";

const money = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const today = () => new Date().toISOString().slice(0, 10);

function PropertyForm({ p }: { p?: { id: string; name: string; address: string | null; purchasePrice: number; closingCosts: number; landPct: number; rentalPct: number; inServiceDate: string | null } }) {
  return (
    <form action={saveProperty} className="card p-8 space-y-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      <h2 className="font-serif text-xl font-bold">{p ? "Property details" : "Add your property"}</h2>
      <div className="grid md:grid-cols-3 gap-4">
        <label><span className="label block mb-1">Nickname</span><input name="name" required defaultValue={p?.name} placeholder="e.g. Maple St duplex" className="field" /></label>
        <label className="md:col-span-2"><span className="label block mb-1">Address</span><input name="address" defaultValue={p?.address ?? ""} className="field" /></label>
        <label><span className="label block mb-1">Purchase price ($)</span><input name="purchasePrice" type="number" step="0.01" min="1" required defaultValue={p?.purchasePrice} className="field" /></label>
        <label><span className="label block mb-1">Closing costs added to basis ($)</span><input name="closingCosts" type="number" step="0.01" min="0" defaultValue={p?.closingCosts ?? 0} className="field" /></label>
        <label><span className="label block mb-1">Land value (%)</span><input name="landPct" type="number" step="0.1" min="0" max="100" required defaultValue={p?.landPct ?? 20} className="field" /></label>
        <label><span className="label block mb-1">Share of home rented out (%)</span><input name="rentalPct" type="number" step="0.1" min="0" max="100" required defaultValue={p?.rentalPct ?? 50} className="field" /></label>
        <label><span className="label block mb-1">Available for rent since</span><input name="inServiceDate" type="date" defaultValue={p?.inServiceDate ?? ""} className="field" /></label>
      </div>
      <p className="text-xs text-stone-400">The rented share is usually by square footage (e.g. rented rooms ÷ total living area). Land is not depreciable; use your county assessment ratio.</p>
      <button className="btn">{p ? "Save changes" : "Create property"}</button>
    </form>
  );
}

export default async function BusinessPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const user = await requireProduct("business");
  const { p } = await searchParams;
  const properties = await db.property.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
  const prop = properties.find(x => x.id === p) ?? properties[0];

  if (!prop) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-2">House Hacking Business</h1>
          <p className="text-stone-500">Start by adding the home you bought and how much of it you rent out.</p>
        </div>
        <PropertyForm />
      </div>
    );
  }

  const [expenses, incomes] = await Promise.all([
    db.expense.findMany({ where: { propertyId: prop.id, userId: user.id }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] }),
    db.rentIncome.findMany({ where: { propertyId: prop.id, userId: user.id }, orderBy: { date: "desc" } }),
  ]);
  const capital = expenses.filter(e => e.category === "capital").reduce((s, e) => s + e.amount, 0);
  const operating = expenses.filter(e => e.category !== "capital").reduce((s, e) => s + e.amount, 0);
  const rent = incomes.reduce((s, i) => s + i.amount, 0);
  const totalCost = prop.purchasePrice + prop.closingCosts + capital + operating;
  const year = new Date().getFullYear();
  const catLabel = (k: string) => CATEGORIES.find(c => c.key === k)?.label ?? k;

  const cards = [
    ["Total cost of the home", money(totalCost), `Purchase ${money(prop.purchasePrice)} + closing ${money(prop.closingCosts)} + improvements ${money(capital)} + operating ${money(operating)}`],
    ["Rent collected", money(rent), `${incomes.length} payment${incomes.length === 1 ? "" : "s"} recorded`],
    ["Operating cost less rent", money(operating - rent), operating - rent <= 0 ? "Rent covers your running costs" : "Running costs exceed rent"],
  ];

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-2">House Hacking Business</h1>
          <p className="text-stone-500">{prop.name}{prop.address ? ` · ${prop.address}` : ""}</p>
          <p className="text-xs text-stone-400 mt-1">Rent you log here also shows in your <Link href="/app/budget" className="underline">Budget Planner</Link>, subtracted from your housing cost.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {properties.length > 1 && properties.map(x => <Link key={x.id} href={`/app/business?p=${x.id}`} className={x.id === prop.id ? "btn" : "btn-ghost !border !border-stone-200"}>{x.name}</Link>)}
          <Link href="/app/business/lease" className="btn-ghost !border !border-stone-200">Leases</Link>
          <Link href={`/app/business/tax?p=${prop.id}&year=${year}`} className="btn-gold">Open tax sheet</Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {cards.map(([label, value, note]) => (
          <div key={label} className="card p-6">
            <p className="label mb-2">{label}</p>
            <p className="font-serif text-3xl font-bold">{value}</p>
            <p className="text-[11px] text-stone-400 mt-2">{note}</p>
          </div>
        ))}
      </div>

      <section className="card p-8">
        <h2 className="font-serif text-xl font-bold mb-1">Log a cost or receipt</h2>
        <p className="text-xs text-stone-400 mb-5">Choose how the cost is used. It decides how it lands on your tax sheet.</p>
        <form action={addExpense} encType="multipart/form-data" className="grid md:grid-cols-4 gap-4">
          <input type="hidden" name="propertyId" value={prop.id} />
          <label><span className="label block mb-1">Date</span><input name="date" type="date" required defaultValue={today()} className="field" /></label>
          <label><span className="label block mb-1">Vendor</span><input name="vendor" required placeholder="e.g. Home Depot" className="field" /></label>
          <label><span className="label block mb-1">Amount ($)</span><input name="amount" type="number" step="0.01" min="0.01" required className="field" /></label>
          <label><span className="label block mb-1">Category</span><select name="category" className="field">{CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
          <label><span className="label block mb-1">Used for</span><select name="use" defaultValue="shared" className="field">{USES.map(u => <option key={u.key} value={u.key}>{u.label}</option>)}</select></label>
          <label className="md:col-span-2"><span className="label block mb-1">Note</span><input name="note" className="field" /></label>
          <label><span className="label block mb-1">Receipt (photo or PDF, 10MB max)</span><input name="receipt" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" className="field !py-2" /></label>
          <div className="md:col-span-4"><button className="btn">Add cost</button></div>
        </form>
      </section>

      <div className="grid lg:grid-cols-3 gap-8">
        <section className="card p-8 lg:col-span-2 overflow-x-auto">
          <h2 className="font-serif text-xl font-bold mb-4">Costs &amp; receipts</h2>
          {expenses.length === 0 ? <p className="text-sm text-stone-400">No costs yet.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="label text-left"><th className="pb-3">Date</th><th className="pb-3">Vendor</th><th className="pb-3">Category</th><th className="pb-3">Use</th><th className="pb-3 text-right">Amount</th><th className="pb-3"></th></tr></thead>
              <tbody className="divide-y divide-stone-100">
                {expenses.map(e => (
                  <tr key={e.id}>
                    <td className="py-2 whitespace-nowrap">{e.date}</td>
                    <td className="py-2">{e.vendor}{e.note && <span className="block text-[11px] text-stone-400">{e.note}</span>}</td>
                    <td className="py-2">{catLabel(e.category).replace(/ \(.*\)/, "")}</td>
                    <td className="py-2 capitalize">{e.use}</td>
                    <td className="py-2 text-right font-semibold">{money(e.amount)}</td>
                    <td className="py-2 text-right whitespace-nowrap">
                      {e.receiptPath && <a href={`/api/receipts/${e.id}`} target="_blank" className="text-gold text-xs font-semibold mr-3">Receipt</a>}
                      <form action={deleteExpense} className="inline"><input type="hidden" name="id" value={e.id} /><button aria-label="Delete cost" className="text-stone-300 hover:text-rose-500 cursor-pointer">✕</button></form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card p-8">
          <h2 className="font-serif text-xl font-bold mb-4">Rent income</h2>
          <form action={addIncome} className="grid grid-cols-2 gap-3 mb-6">
            <input type="hidden" name="propertyId" value={prop.id} />
            <input name="date" type="date" required defaultValue={today()} className="field" />
            <input name="amount" type="number" step="0.01" min="0.01" required placeholder="Amount ($)" className="field" />
            <input name="note" placeholder="Note (e.g. Sept rent)" className="field col-span-2" />
            <button className="btn col-span-2">Add rent</button>
          </form>
          <ul className="space-y-3">
            {incomes.map(i => (
              <li key={i.id} className="flex items-center justify-between text-sm">
                <span>{i.date}{i.note && <span className="text-stone-400"> · {i.note}</span>}</span>
                <span className="flex items-center gap-3 font-semibold text-emerald-600">{money(i.amount)}
                  <form action={deleteIncome}><input type="hidden" name="id" value={i.id} /><button aria-label="Delete rent" className="text-stone-300 hover:text-rose-500 cursor-pointer font-normal">✕</button></form>
                </span>
              </li>
            ))}
            {incomes.length === 0 && <p className="text-sm text-stone-400">No rent recorded yet.</p>}
          </ul>
        </section>
      </div>

      <PropertyForm p={prop} />
      <details className="text-sm text-stone-400"><summary className="cursor-pointer">Add another property</summary><div className="mt-4"><PropertyForm /></div></details>
    </div>
  );
}
