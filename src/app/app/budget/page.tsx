import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { hasAccess, requireProduct } from "@/lib/entitlements";
import { ASSUMPTIONS, prerequisites, startingTrack } from "@/lib/readiness";
import { GROUPS, LINK, groupShares, monthlyOf, paycheckSavingsLine } from "@/lib/budget-builder";
import { addBudgetItem, deleteBudgetItem, logPaycheck } from "./actions";
import { applySuggestion } from "./build/actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const PER_MONTH: Record<string, number> = { daily: 30, weekly: 52 / 12, monthly: 1, seasonal: 4 / 12, yearly: 1 / 12 };

type Row = { key: string; name: string; expected: number | null; actual: number; period: "monthly" | "annual"; monthActual: number; note?: string; href?: string; suggest?: { amount: number; label: string; href: string } };

export default async function BudgetPage({ searchParams }: { searchParams: Promise<{ tracker?: string; paid?: string; job?: string; saved?: string }> }) {
  const user = await requireProduct("budget");
  const { tracker, paid, job, saved } = await searchParams;
  const profile = await db.budgetProfile.findUnique({ where: { userId: user.id } });
  // First visit: start with the plan (income, goals, home savings, prerequisites). "Skip" goes straight to the tracker.
  if (!profile && tracker !== "1") redirect("/app/budget/plan");
  const now = new Date();
  const month = now.toISOString().slice(0, 7), year = now.toISOString().slice(0, 4);
  const [items, lines, subleases, rentIncome, homeTasks, wantItems, homeAccess] = await Promise.all([
    db.budgetItem.findMany({ where: { userId: user.id }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] }),
    db.budgetLine.findMany({ where: { userId: user.id }, orderBy: { sort: "asc" } }),
    db.sublease.findMany({ where: { userId: user.id, active: true }, include: { payments: { where: { month } } } }),
    db.rentIncome.findMany({ where: { userId: user.id, date: { startsWith: month } } }),
    db.homeTask.findMany({ where: { userId: user.id, cost: { not: null } }, select: { cost: true, frequency: true } }),
    db.catalogItem.findMany({ where: { userId: user.id, type: "want", price: { not: null } }, select: { price: true } }),
    hasAccess(user.id, "home"),
  ]);
  const sum = (type: string) => items.filter(i => i.type === type).reduce((s, i) => s + i.amount, 0);
  const income = sum("income"), expenses = sum("expense"), savings = sum("savings");
  const savedThisMonth = items.filter(i => i.type === "savings" && i.date.startsWith(month)).reduce((s, i) => s + i.amount, 0);
  const savingsTarget = profile ? profile.monthlyIncome * (profile.savePct / 100) : 0;
  const track = profile ? startingTrack(prerequisites(profile)) : null;
  const takeHome = profile?.monthlyIncome ?? 0;

  // What other tools suggest for a line.
  const homeMonthly = homeTasks.reduce((s, t) => s + (t.cost ?? 0) * (PER_MONTH[t.frequency] ?? 1), 0);
  const homeWantsTotal = wantItems.reduce((s, i) => s + (i.price ?? 0), 0);
  const suggestions: Record<string, { amount: number; label: string; href: string } | undefined> = {
    [LINK.homeUpkeep]: homeAccess && homeMonthly > 0 ? { amount: homeMonthly, label: "Home Manager", href: "/app/home" } : undefined,
    [LINK.homeWants]: homeAccess && homeWantsTotal > 0 ? { amount: homeWantsTotal, label: "your Home Manager wants", href: "/app/home" } : undefined,
    [LINK.homeFund]: profile && savingsTarget > 0 ? { amount: savingsTarget, label: "your plan", href: "/app/budget/plan" } : undefined,
  };

  const spent = (name: string, prefix: string) => items.filter(i => i.type !== "income" && i.category.toLowerCase() === name.toLowerCase() && i.date.startsWith(prefix)).reduce((s, i) => s + i.amount, 0);
  const lineNames = new Set(lines.map(l => l.name.toLowerCase()));
  const rentPaid = subleases.filter(s => s.payments.length).reduce((s, x) => s + x.rent, 0);
  const rentExpected = subleases.reduce((s, x) => s + x.rent, 0);
  const rentalIncome = rentIncome.reduce((s, r) => s + r.amount, 0);

  // Group -> parent -> rows. Housing also gets the room rent and rental income other tools know about.
  const grouped = GROUPS.map(g => {
    const parents = new Map<string, Row[]>();
    for (const l of lines.filter(l => l.group === g.key)) {
      const prefix = l.period === "annual" ? year : month;
      const actual = spent(l.name, prefix);
      const row: Row = { key: l.id, name: l.name, expected: l.expected, actual, period: l.period as "monthly" | "annual", monthActual: spent(l.name, month), suggest: suggestions[l.name] };
      parents.set(l.parent, [...(parents.get(l.parent) ?? []), row]);
    }
    if (g.key === "needs") {
      const housing = parents.get("Housing") ?? [];
      if (subleases.length) housing.push({ key: "sub", name: "Room rentals (Sublease Manager)", expected: -rentExpected, actual: -rentPaid, monthActual: -rentPaid, period: "monthly", note: "Rent from roommates, subtracted from your housing cost", href: "/app/renter/subleases" });
      if (rentalIncome > 0) housing.push({ key: "biz", name: "Rental income (House Hacking Business)", expected: null, actual: -rentalIncome, monthActual: -rentalIncome, period: "monthly", href: "/app/business" });
      if (housing.length) parents.set("Housing", housing);
    }
    const rows = [...parents.values()].flat();
    return {
      ...g, parents: [...parents.entries()],
      expected: rows.reduce((s, r) => s + (r.expected == null ? 0 : monthlyOf({ expected: r.expected, period: r.period })), 0),
      actual: rows.reduce((s, r) => s + r.monthActual, 0),
    };
  });
  const unbudgeted = items.filter(i => i.type !== "income" && i.date.startsWith(month) && !lineNames.has(i.category.toLowerCase())).reduce((s, i) => s + i.amount, 0);
  // Paychecks: income this month by job (no budget built yet: split the non-savings part 50/30 like the classic rule), and how a paycheck splits under their budget.
  const shares = groupShares(lines) ?? (profile ? { needs: (100 - profile.savePct) * 0.625 / 100, wants: (100 - profile.savePct) * 0.375 / 100, savings: profile.savePct / 100 } : null);
  const byJob = new Map<string, number>();
  for (const i of items) if (i.type === "income" && i.date.startsWith(month)) byJob.set(i.category, (byJob.get(i.category) ?? 0) + i.amount);
  const jobs = Array.from(new Set(items.filter(i => i.type === "income").map(i => i.category)));
  const incomeThisMonth = [...byJob.values()].reduce((a, b) => a + b, 0);
  const paidAmt = parseFloat(paid ?? "");
  const savingsLine = paycheckSavingsLine(lines);
  const steps = [
    { done: !!profile, label: "Tell us your income and savings", href: "/app/budget/plan" },
    { done: lines.length > 0, label: "Build your monthly budget", href: "/app/budget/build" },
    { done: !!profile?.hasHysa, label: "Find a high-yield savings account", href: "/app/budget/savings" },
    { done: items.some(i => i.type === "income"), label: "Log your first paycheck", href: "#got-paid" },
  ];
  const categories = Array.from(new Set([...lines.map(l => l.name), ...items.map(i => i.category)]));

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
        <p className="text-stone-500">Needs, wants and savings, connected to your home, your rentals and your plan.</p>
        <div className="flex gap-2 mt-4 flex-wrap"><Link href="/app/budget/savings" className="btn-ghost !border !border-stone-200">High-yield savings finder</Link><Link href="/app/budget/plan" className="btn-ghost !border !border-stone-200">My plan</Link></div>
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

      {steps.some(st => !st.done) && (
        <section className="card p-6">
          <p className="label text-gold mb-3">Getting started: {steps.filter(st => st.done).length} of {steps.length} done</p>
          <ol className="grid sm:grid-cols-2 gap-2 text-sm">
            {steps.map((st, i) => (
              <li key={st.label}>
                <Link href={st.href} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${st.done ? "text-stone-400" : "bg-stone-50 hover:bg-stone-100 font-semibold"}`}>
                  <span className={`w-6 h-6 shrink-0 rounded-full grid place-items-center text-xs ${st.done ? "bg-emerald-100 text-emerald-700" : "border border-stone-300"}`}>{st.done ? "✓" : i + 1}</span>
                  <span className={st.done ? "line-through" : ""}>{st.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section id="got-paid" className="card p-6 md:p-8 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-serif text-2xl font-bold">Got paid?</h2>
            <p className="text-sm text-stone-500">Log each paycheck from each job. We&apos;ll show you where it should go.</p>
          </div>
          {byJob.size > 0 && (
            <div className="text-sm text-right">
              <p className="label mb-1">This month</p>
              {[...byJob.entries()].map(([j, v]) => <p key={j}>{j}: <b>{money(v)}</b></p>)}
              <p className="text-stone-500">Total {money(incomeThisMonth)}{takeHome > 0 && <> of the {money(takeHome)} your plan expects</>}</p>
            </div>
          )}
        </div>
        {paidAmt > 0 && shares && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900">
            <p className="font-semibold mb-1">Logged {money(paidAmt)} from {job}. Here&apos;s where it goes:</p>
            <p>Needs <b>{money(paidAmt * shares.needs)}</b> · Wants <b>{money(paidAmt * shares.wants)}</b> · Savings <b>{money(paidAmt * shares.savings)}</b></p>
            <p className="text-xs mt-1">{saved ? `We logged the ${money(paidAmt * shares.savings)} savings transfer to "${savingsLine}". Make sure you actually move it in your bank app.` : "Move the savings part to your savings account today, before it gets spent."}</p>
          </div>
        )}
        <form action={logPaycheck} className="grid sm:grid-cols-[140px_1fr_150px] gap-3 items-end">
          <label className="block"><span className="label block mb-1">Amount ($)</span><input name="amount" type="number" step="0.01" min="0.01" required placeholder="420" className="field" /></label>
          <label className="block"><span className="label block mb-1">Which job?</span><input name="job" list="jobs" required maxLength={60} placeholder="e.g. Campus cafe" className="field" /></label>
          <label className="block"><span className="label block mb-1">Payday</span><input name="date" type="date" defaultValue={now.toISOString().slice(0, 10)} className="field" /></label>
          <datalist id="jobs">{jobs.map(j => <option key={j} value={j} />)}</datalist>
          <label className="flex items-center gap-2 text-sm sm:col-span-2 cursor-pointer">
            <input type="checkbox" name="save" defaultChecked={!!shares} className="accent-[#b8893a]" />
            <span>Also log my savings transfer{shares ? ` (${Math.round(shares.savings * 100)}% of this paycheck)` : ""} to &ldquo;{savingsLine}&rdquo;</span>
          </label>
          <button className="btn-gold">Log paycheck</button>
        </form>
      </section>

      {profile && !profile.hasHysa && profile.currentSavings > 0 && (
        <Link href="/app/budget/savings" className="card p-6 flex items-center justify-between gap-4 flex-wrap hover:border-gold/60">
          <div>
            <p className="label text-gold mb-1">Your savings could earn more</p>
            <p className="font-semibold">{money(profile.currentSavings)} in a regular account earns about {money(profile.currentSavings * ASSUMPTIONS.regularApy / 100)} a year. In a high-yield account, closer to {money(profile.currentSavings * ASSUMPTIONS.hysaApy / 100)}.</p>
          </div>
          <span className="btn">Find an account</span>
        </Link>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {cards.map(([label, value, color]) => (
          <div key={label} className="card p-6">
            <p className="label mb-2">{label}</p>
            <p className={`font-serif text-2xl font-bold ${color}`}>{money(value)}</p>
          </div>
        ))}
      </div>

      <p className="label -mb-6">Other income, a bill or a purchase</p>
      <form action={addBudgetItem} className="card p-6 grid md:grid-cols-[130px_140px_1fr_1fr_150px_auto] gap-3">
        <select name="type" className="field"><option value="expense">Expense</option><option value="income">Income</option><option value="savings">Savings</option></select>
        <input name="amount" type="number" step="0.01" min="0.01" required placeholder="Amount" className="field" />
        <input name="category" list="cats" required placeholder="Category (pick a budget line)" className="field" />
        <input name="description" placeholder="Note (optional)" className="field" />
        <input name="date" type="date" defaultValue={now.toISOString().slice(0, 10)} className="field" />
        <button className="btn">Add</button>
        <datalist id="cats">{categories.map(c => <option key={c} value={c} />)}</datalist>
      </form>

      <section className="card p-6 md:p-8">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div><h2 className="font-serif text-2xl font-bold">This month&apos;s budget</h2><p className="text-sm text-stone-500">Expected max vs. what you&apos;ve actually spent, line by line.</p></div>
          {lines.length > 0 && <Link href="/app/budget/build" className="btn-ghost !border !border-stone-200">Edit budget</Link>}
        </div>
        {lines.length === 0 ? (
          <div className="rounded-2xl bg-stone-50 p-6 text-center">
            <p className="font-serif text-xl font-bold mb-1">Decide what you want your money to do.</p>
            <p className="text-sm text-stone-500 mb-4">{profile && profile.monthlyIncome > 0 ? "Pick a split, and we'll build your needs, wants and savings lines." : "Set up your plan first so we know your take-home pay."}</p>
            <Link href={profile && profile.monthlyIncome > 0 ? "/app/budget/build" : "/app/budget/plan"} className="btn-gold">{profile && profile.monthlyIncome > 0 ? "Build my budget" : "Set up my plan"}</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead><tr className="text-left label"><th className="pb-3">Category</th><th className="pb-3 text-right">Expected max</th><th className="pb-3 text-right">Actual</th><th className="pb-3 text-right">Left</th><th className="pb-3 text-right">% of take-home</th></tr></thead>
              <tbody>
                {grouped.map(g => (
                  <GroupRows key={g.key} label={g.label} parents={g.parents} expected={g.expected} actual={g.actual} takeHome={takeHome} />
                ))}
                {unbudgeted > 0 && <tr className="border-t border-stone-100"><td className="py-3 text-stone-500" colSpan={2}>Unbudgeted spending this month (no matching line)</td><td className="py-3 text-right font-semibold text-rose-500">{money(unbudgeted)}</td><td colSpan={2} /></tr>}
              </tbody>
            </table>
          </div>
        )}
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
  );
}

const left = (expected: number, actual: number) => expected - actual;
const Left = ({ v }: { v: number }) => <span className={v < 0 ? "text-rose-500 font-semibold" : "text-emerald-600"}>{v < 0 ? "-" : ""}{money(Math.abs(v))}</span>;

function GroupRows({ label, parents, expected, actual, takeHome }: { label: string; parents: [string, Row[]][]; expected: number; actual: number; takeHome: number }) {
  return (
    <>
      <tr className="bg-stone-50"><td className="py-3 px-3 font-serif text-lg font-bold">{label}</td><td className="py-3 text-right font-bold">{money(expected)}</td><td className="py-3 text-right font-bold">{money(actual)}</td><td className="py-3 text-right font-bold"><Left v={left(expected, actual)} /></td><td className="py-3 pr-3 text-right font-bold">{takeHome ? `${((expected / takeHome) * 100).toFixed(0)}%` : ""}</td></tr>
      {parents.map(([parent, rows]) => {
        const pExp = rows.reduce((s, r) => s + (r.expected == null ? 0 : monthlyOf({ expected: r.expected, period: r.period })), 0);
        const pAct = rows.reduce((s, r) => s + r.monthActual, 0);
        const single = rows.length === 1 && rows[0].name === parent;
        return (
          <RowsBlock key={parent} parent={parent} rows={single ? [] : rows} single={single ? rows[0] : null} pExp={pExp} pAct={pAct} takeHome={takeHome} />
        );
      })}
    </>
  );
}

function RowsBlock({ parent, rows, single, pExp, pAct, takeHome }: { parent: string; rows: Row[]; single: Row | null; pExp: number; pAct: number; takeHome: number }) {
  const head = single ?? null;
  return (
    <>
      <tr className="border-t border-stone-100"><td className="pt-3 pb-1 pl-3 font-semibold">{head ? <RowName r={head} /> : parent}</td><td className="pt-3 pb-1 text-right font-semibold">{head ? Exp(head) : money(pExp)}</td><td className="pt-3 pb-1 text-right font-semibold">{head ? Act(head) : money(pAct)}</td><td className="pt-3 pb-1 text-right"><Left v={head ? rowLeft(head) : left(pExp, pAct)} /></td><td className="pt-3 pb-1 pr-3 text-right text-stone-400">{takeHome ? `${((pExp / takeHome) * 100).toFixed(1)}%` : ""}</td></tr>
      {head?.suggest && <Suggest r={head} />}
      {rows.map(r => (
        <RowFragment key={r.key} r={r} takeHome={takeHome} />
      ))}
    </>
  );
}

const rowLeft = (r: Row) => (r.expected == null ? 0 : left(r.expected, r.actual));
const Exp = (r: Row) => (r.expected == null ? "—" : `${r.expected < 0 ? "-" : ""}${money(Math.abs(r.expected))}${r.period === "annual" ? "/yr" : ""}`);
const Act = (r: Row) => `${r.actual < 0 ? "-" : ""}${money(Math.abs(r.actual))}${r.period === "annual" ? " YTD" : ""}`;

function RowName({ r }: { r: Row }) {
  return <>{r.href ? <Link href={r.href} className="underline decoration-dotted">{r.name}</Link> : r.name}</>;
}

function Suggest({ r }: { r: Row }) {
  if (!r.suggest) return null;
  return (
    <tr><td colSpan={5} className="pl-8 pb-2 text-xs text-stone-500">
      <form action={applySuggestion} className="flex items-center gap-2 flex-wrap">
        <input type="hidden" name="name" value={r.name} /><input type="hidden" name="amount" value={r.suggest.amount} />
        Suggested {money(r.suggest.amount)}{r.period === "annual" ? "/yr" : "/mo"} from <Link href={r.suggest.href} className="underline">{r.suggest.label}</Link>.
        <button className="btn-ghost !py-0.5 !px-2 text-xs !border !border-stone-200">Use it</button>
      </form>
    </td></tr>
  );
}

function RowFragment({ r, takeHome }: { r: Row; takeHome: number }) {
  const monthlyExp = r.expected == null ? 0 : monthlyOf({ expected: r.expected, period: r.period });
  return (
    <>
      <tr>
        <td className="py-1.5 pl-8 text-stone-700"><RowName r={r} />{r.note && <span className="block text-[11px] text-stone-400">{r.note}</span>}</td>
        <td className="py-1.5 text-right">{Exp(r)}</td>
        <td className="py-1.5 text-right">{Act(r)}</td>
        <td className="py-1.5 text-right"><Left v={rowLeft(r)} /></td>
        <td className="py-1.5 pr-3 text-right text-stone-400">{takeHome && r.expected != null ? `${((monthlyExp / takeHome) * 100).toFixed(1)}%` : ""}</td>
      </tr>
      <Suggest r={r} />
    </>
  );
}
