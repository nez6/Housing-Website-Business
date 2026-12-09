import Link from "next/link";
import { db } from "@/lib/db";
import { requireMoney } from "@/lib/entitlements";
import { KINDS, parseSuggested, SCHED_C } from "@/lib/categorize";
import { CATEGORIES, USES } from "@/lib/tax";
import { TxnRow } from "@/components/money/TxnRow";
import { acceptSuggestions, categorize, deleteRule, uncategorize } from "../actions";

const PAGE = 100;

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ view?: string; kind?: string; q?: string }> }) {
  const user = await requireMoney();
  const sp = await searchParams;
  const view = sp.view === "done" ? "done" : "review";
  const kind = KINDS.some(k => k.key === sp.kind) ? sp.kind : undefined;
  const search = (sp.q ?? "").slice(0, 60);

  const where = {
    userId: user.id,
    ...(view === "review" ? { kind: null } : { kind: kind ?? { not: null } }),
    ...(search ? { name: { contains: search } } : {}),
  };
  const [txns, total, toReview, withSuggestion, properties, lines, rules] = await Promise.all([
    db.bankTransaction.findMany({ where, include: { account: true }, orderBy: { date: "desc" }, take: PAGE }),
    db.bankTransaction.count({ where }),
    db.bankTransaction.count({ where: { userId: user.id, kind: null } }),
    db.bankTransaction.count({ where: { userId: user.id, kind: null, suggested: { not: null } } }),
    db.property.findMany({ where: { userId: user.id }, select: { id: true, name: true } }),
    db.budgetLine.findMany({ where: { userId: user.id }, select: { name: true }, orderBy: { sort: "asc" } }),
    db.categoryRule.findMany({ where: { userId: user.id }, orderBy: { match: "asc" } }),
  ]);
  const categories = Array.from(new Set([...lines.map(l => l.name), "Paycheck", "Groceries", "Insurance", "Medical", "Giving", "Internet and phone", "Other spending", "Other income"]));
  const kindLabel = (k: string | null) => KINDS.find(x => x.key === k)?.label ?? "—";
  const props = properties.map(p => ({ key: p.id, label: p.name }));

  return (
    <div className="space-y-8">
      <div>
        <Link href="/app/money" className="text-xs text-stone-400 hover:text-ink">← Money &amp; taxes</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-1">Transactions</h1>
        <p className="text-stone-500">Confirm what each one is. It then lands in your Budget Planner, rental business or tax estimate automatically.</p>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-1">
          <Link href="/app/money/transactions" className={`btn-ghost ${view === "review" ? "!text-ink font-semibold" : ""}`}>Needs review ({toReview})</Link>
          <Link href="/app/money/transactions?view=done" className={`btn-ghost ${view === "done" ? "!text-ink font-semibold" : ""}`}>Categorized</Link>
        </div>
        <form method="get" className="flex gap-2">
          <input type="hidden" name="view" value={view} />
          {view === "done" && <select name="kind" defaultValue={kind ?? ""} className="field !py-2 !w-auto"><option value="">All kinds</option>{KINDS.map(k => <option key={k.key} value={k.key}>{k.label}</option>)}</select>}
          <input name="q" defaultValue={search} placeholder="Search description" className="field !py-2 !w-48" />
          <button className="btn !py-2">Filter</button>
        </form>
      </div>

      {view === "review" && withSuggestion > 0 && (
        <form action={acceptSuggestions} className="card p-5 flex items-center justify-between gap-4 flex-wrap">
          <p className="text-sm"><b>{withSuggestion}</b> transactions have a suggested category. Skim the list, fix any that are wrong, then accept the rest at once.</p>
          <button className="btn-gold">Accept all suggestions</button>
        </form>
      )}

      <section className="card p-6">
        {txns.length === 0 && <p className="text-sm text-stone-400">{view === "review" ? "All caught up. New transactions show up here after each sync or import." : "Nothing here yet."}</p>}
        {view === "review" ? txns.map(t => {
          const s = parseSuggested(t.suggested);
          return (
            <TxnRow key={t.id} id={t.id} date={t.date} name={t.merchant ? `${t.merchant} (${t.name})` : t.name} amount={t.amount} account={t.account.name}
              init={s ?? {}} suggested={!!s} kinds={KINDS.map(k => ({ key: k.key, label: k.label }))} schedE={CATEGORIES.map(c => ({ key: c.key, label: c.label }))}
              uses={USES.map(u => ({ key: u.key, label: u.label }))} properties={props} schedC={[...SCHED_C]} categories={categories} action={categorize} />
          );
        }) : (
          <table className="w-full text-sm">
            <thead><tr className="label text-left"><th className="pb-2">Date</th><th className="pb-2">Description</th><th className="pb-2">Kind</th><th className="pb-2">Category</th><th className="pb-2 text-right">Amount</th><th /></tr></thead>
            <tbody className="divide-y divide-stone-100">
              {txns.map(t => (
                <tr key={t.id}>
                  <td className="py-2 text-xs text-stone-400 whitespace-nowrap">{t.date}</td>
                  <td className="py-2 max-w-xs truncate" title={t.name}>{t.merchant ?? t.name}</td>
                  <td className="py-2 text-xs">{kindLabel(t.kind)}{t.ruleId ? " · rule" : ""}</td>
                  <td className="py-2 text-xs text-stone-500">{t.kind === "rental_expense" ? CATEGORIES.find(c => c.key === t.schedE)?.label : t.category}{t.propertyId ? ` · ${properties.find(p => p.id === t.propertyId)?.name ?? ""}` : ""}</td>
                  <td className={`py-2 text-right font-semibold ${t.amount > 0 ? "text-emerald-600" : ""}`}>{t.amount > 0 ? "+" : "-"}${Math.abs(t.amount).toFixed(2)}</td>
                  <td className="py-2 text-right"><form action={uncategorize}><input type="hidden" name="id" value={t.id} /><button className="text-xs text-stone-400 hover:text-ink cursor-pointer">Redo</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {total > PAGE && <p className="text-xs text-stone-400 mt-4">Showing the newest {PAGE} of {total}. Save some to see more, or filter.</p>}
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-xl font-bold mb-1">Your rules</h2>
        <p className="text-xs text-stone-400 mb-4">Applied to every new transaction. Make one from any row with &ldquo;Always do this&rdquo;.</p>
        {rules.length === 0 ? <p className="text-sm text-stone-400">No rules yet.</p> : (
          <ul className="divide-y divide-stone-100">
            {rules.map(r => (
              <li key={r.id} className="flex items-center justify-between py-2 text-sm">
                <span>Contains <b>&ldquo;{r.match}&rdquo;</b> → {kindLabel(r.kind)}{r.category ? ` · ${r.category}` : ""}{r.schedE ? ` · ${CATEGORIES.find(c => c.key === r.schedE)?.label}` : ""}</span>
                <form action={deleteRule}><input type="hidden" name="id" value={r.id} /><button className="text-xs text-stone-400 hover:text-rose-600 cursor-pointer">Delete</button></form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
