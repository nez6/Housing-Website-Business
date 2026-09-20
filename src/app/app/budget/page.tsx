import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { prerequisites, startingTrack } from "@/lib/readiness";
import { addBudgetItem, deleteBudgetItem, deleteBudgetLimit, setBudgetLimit } from "./actions";

const money = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export default async function BudgetPage({ searchParams }: { searchParams: Promise<{ tracker?: string }> }) {
  const user = await requireProduct("budget");
  const { tracker } = await searchParams;
  const profile = await db.budgetProfile.findUnique({ where: { userId: user.id } });
  // First visit: start with the plan (income, goals, home savings, prerequisites). "Skip" goes straight to the tracker.
  if (!profile && tracker !== "1") redirect("/app/budget/plan");
  const [items, limits] = await Promise.all([
    db.budgetItem.findMany({ where: { userId: user.id }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] }),
    db.budgetLimit.findMany({ where: { userId: user.id }, orderBy: { category: "asc" } }),
  ]);
  const sum = (type: string) => items.filter(i => i.type === type).reduce((s, i) => s + i.amount, 0);
  const income = sum("income"), expenses = sum("expense"), savings = sum("savings");
  const categories = Array.from(new Set(items.map(i => i.category)));
  const month = new Date().toISOString().slice(0, 7);
  const savedThisMonth = items.filter(i => i.type === "savings" && i.date.startsWith(month)).reduce((s, i) => s + i.amount, 0);
  const savingsTarget = profile ? profile.monthlyIncome * (profile.savePct / 100) : 0;
  const track = profile ? startingTrack(prerequisites(profile)) : null;

  const cards = [
    ["Income", income, "text-emerald-600"],
    ["Expenses", expenses, "text-rose-600"],
    ["Savings", savings, "text-indigo-600"],
    ["Left over", income - expenses - savings, "text-ink"],
  ] as const;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-4xl font-bold mb-2">Budget Planner</h1>
        <p className="text-stone-500">Income, spending limits and savings in one view.</p>
      </div>

      {profile ? (
        <div className="card p-6 grid md:grid-cols-[1fr_auto] gap-6 items-center">
          <div>
            <p className="label text-gold mb-1">Your plan</p>
            <p className="font-semibold mb-1">Saving {profile.savePct}% of take-home for your home: {money(savingsTarget)} a month.</p>
            <div className="flex items-center gap-3 my-2"><div className="h-2 flex-1 bg-stone-100 rounded-full overflow-hidden"><div className="h-full bg-gold" style={{ width: `${savingsTarget ? Math.min((savedThisMonth / savingsTarget) * 100, 100) : 0}%` }} /></div><span className="text-xs text-stone-400 whitespace-nowrap">{money(savedThisMonth)} saved this month</span></div>
            <p className="text-sm text-stone-500">{track === "buy" ? "You've met the prerequisites: your first program is the buying track." : "Your first program is the Renter Playbook until the prerequisites are done."}</p>
          </div>
          <Link href="/app/budget/plan" className="btn">View or edit my plan</Link>
        </div>
      ) : (
        <div className="card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="font-semibold">Set up your plan</p><p className="text-sm text-stone-500">Tell us your income and goals and get your definition of ready.</p></div>
          <Link href="/app/budget/plan" className="btn-gold">Start</Link>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {cards.map(([label, value, color]) => (
          <div key={label} className="card p-6">
            <p className="label mb-2">{label}</p>
            <p className={`font-serif text-2xl font-bold ${color}`}>{money(value)}</p>
          </div>
        ))}
      </div>

      <form action={addBudgetItem} className="card p-6 grid md:grid-cols-[130px_140px_1fr_1fr_150px_auto] gap-3">
        <select name="type" className="field"><option value="expense">Expense</option><option value="income">Income</option><option value="savings">Savings</option></select>
        <input name="amount" type="number" step="0.01" min="0.01" required placeholder="Amount" className="field" />
        <input name="category" list="cats" required placeholder="Category" className="field" />
        <input name="description" placeholder="Note (optional)" className="field" />
        <input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="field" />
        <button className="btn">Add</button>
        <datalist id="cats">{categories.map(c => <option key={c} value={c} />)}</datalist>
      </form>

      <div className="grid lg:grid-cols-3 gap-8">
        <section className="card p-8 lg:col-span-2">
          <h2 className="font-serif text-xl font-bold mb-6">Spending vs limits</h2>
          <div className="space-y-6">
            {limits.map(l => {
              const actual = items.filter(i => i.type === "expense" && i.category === l.category).reduce((s, i) => s + i.amount, 0);
              const over = actual > l.amount;
              return (
                <div key={l.id}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-semibold">{l.category}</span>
                    <span className="flex items-center gap-3 text-stone-400">
                      <span><span className={over ? "font-bold text-rose-500" : "font-bold text-ink"}>{money(actual)}</span> / {money(l.amount)}</span>
                      <form action={deleteBudgetLimit}><input type="hidden" name="id" value={l.id} /><button aria-label="Remove limit" className="hover:text-rose-500 cursor-pointer">✕</button></form>
                    </span>
                  </div>
                  <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                    <div className={`h-full ${over ? "bg-rose-500" : "bg-gold"}`} style={{ width: `${Math.min((actual / l.amount) * 100, 100)}%` }} />
                  </div>
                </div>
              );
            })}
            {limits.length === 0 && <p className="text-sm text-stone-400">No limits yet. Set one below.</p>}
          </div>
          <form action={setBudgetLimit} className="mt-8 flex gap-2 flex-wrap">
            <input name="category" list="cats" required placeholder="Category" className="field !w-auto flex-1" />
            <input name="amount" type="number" step="0.01" min="0.01" required placeholder="Monthly limit" className="field !w-auto flex-1" />
            <button className="btn">Set limit</button>
          </form>
        </section>

        <section className="card p-8">
          <h2 className="font-serif text-xl font-bold mb-6">Recent activity</h2>
          <ul className="space-y-4">
            {items.slice(0, 12).map(i => (
              <li key={i.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{i.category}</p>
                  <p className="text-[11px] text-stone-400 truncate">{i.date}{i.description ? ` · ${i.description}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className={`text-sm font-bold ${i.type === "income" ? "text-emerald-600" : i.type === "savings" ? "text-indigo-600" : "text-rose-600"}`}>{i.type === "income" ? "+" : "-"}{money(i.amount)}</p>
                  <form action={deleteBudgetItem}><input type="hidden" name="id" value={i.id} /><button aria-label="Delete entry" className="text-stone-300 hover:text-rose-500 text-sm cursor-pointer">✕</button></form>
                </div>
              </li>
            ))}
            {items.length === 0 && <p className="text-sm text-stone-400">Nothing yet. Add your first entry above.</p>}
          </ul>
        </section>
      </div>
    </div>
  );
}
