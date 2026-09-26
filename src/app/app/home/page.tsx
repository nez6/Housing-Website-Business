import Link from "next/link";
import { db } from "@/lib/db";
import { hasAccess, requireProduct } from "@/lib/entitlements";
import { LINK } from "@/lib/budget-builder";
import { addCatalogItem, addHomeTask, buyCatalogItem, deleteCatalogItem, deleteHomeTask, logTaskCost, toggleHomeTask } from "./actions";

const AREAS = ["Kitchen", "Living Room", "Bedrooms", "Bathrooms", "Garden", "Garage"];
const FREQUENCIES = ["daily", "weekly", "monthly", "seasonal", "yearly"];
const PER_MONTH: Record<string, number> = { daily: 30, weekly: 52 / 12, monthly: 1, seasonal: 4 / 12, yearly: 1 / 12 };
const usd = (n: number) => `$${Math.round(n).toLocaleString()}`;

export default async function HomePage() {
  const user = await requireProduct("home");
  const month = new Date().toISOString().slice(0, 7);
  const [tasks, items, budgetAccess, upkeepLine, homeSpend] = await Promise.all([
    db.homeTask.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } }),
    db.catalogItem.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } }),
    hasAccess(user.id, "budget"),
    db.budgetLine.findFirst({ where: { userId: user.id, name: LINK.homeUpkeep } }),
    db.budgetItem.findMany({ where: { userId: user.id, type: "expense", category: { in: [LINK.homeUpkeep, LINK.homeWants] }, date: { startsWith: month } }, select: { amount: true } }),
  ]);
  const upkeepMonthly = tasks.reduce((s, t) => s + (t.cost ?? 0) * (PER_MONTH[t.frequency] ?? 1), 0);
  const wantsTotal = items.filter(i => i.type === "want").reduce((s, i) => s + (i.price ?? 0), 0);
  const spentThisMonth = homeSpend.reduce((s, x) => s + x.amount, 0);
  const taskAreas = Array.from(new Set([...AREAS, ...tasks.map(t => t.area)]));
  const catalogCategories = Array.from(new Set([...AREAS, ...items.map(i => i.category)]));

  return (
    <div className="space-y-12">
      <div>
        <h1 className="font-serif text-4xl font-bold mb-2">Home Manager</h1>
        <p className="text-stone-500">Keep your home running, and track what you have and what you still want.</p>
      </div>

      <div className="card p-6 grid md:grid-cols-[1fr_auto] gap-4 items-center">
        <div>
          <p className="label text-gold mb-1">Linked to your budget</p>
          <p className="font-semibold">Upkeep costs about {usd(upkeepMonthly)} a month{wantsTotal > 0 && <span className="font-normal text-stone-600"> · {usd(wantsTotal)} of wants on your list</span>}.</p>
          {budgetAccess ? (
            <p className="text-sm text-stone-500 mt-1">{upkeepLine ? `Budgeted ${usd(upkeepLine.expected)} a month for home upkeep. ` : "Build your budget to set a home upkeep line. "}{usd(spentThisMonth)} spent on the home this month.</p>
          ) : (
            <p className="text-sm text-stone-500 mt-1">Add the Budget Planner to track what your home costs against your budget.</p>
          )}
          <p className="text-xs text-stone-400 mt-1">Add a cost to a task or a price to a want below. Use &ldquo;Log cost&rdquo; or &ldquo;Bought it&rdquo; to record it in your budget.</p>
        </div>
        <Link href={budgetAccess ? "/app/budget" : "/app"} className="btn">{budgetAccess ? "Open the budget" : "Get the Budget Planner"}</Link>
      </div>

      <section className="space-y-6">
        <h2 className="font-serif text-2xl font-bold">Chores &amp; maintenance</h2>
        <form action={addHomeTask} className="card p-6 grid md:grid-cols-[1fr_170px_130px_140px_auto] gap-3">
          <input name="title" required placeholder="e.g. Change HVAC filter" className="field" />
          <select name="area" className="field">{taskAreas.map(a => <option key={a}>{a}</option>)}</select>
          <select name="frequency" defaultValue="weekly" className="field">{FREQUENCIES.map(f => <option key={f}>{f}</option>)}</select>
          <input name="cost" type="number" min={0} step="any" placeholder="Cost each time ($)" className="field" />
          <button className="btn">Add task</button>
        </form>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {taskAreas.filter(a => tasks.some(t => t.area === a)).map(area => (
            <div key={area} className="card p-6">
              <h3 className="label mb-4">{area}</h3>
              <ul className="space-y-3">
                {tasks.filter(t => t.area === area).map(t => (
                  <li key={t.id} className="flex items-center gap-3">
                    <form action={toggleHomeTask}>
                      <input type="hidden" name="id" value={t.id} />
                      <button className={`w-5 h-5 rounded-md border-2 flex items-center justify-center text-white text-[10px] cursor-pointer ${t.done ? "bg-emerald-500 border-emerald-500" : "border-stone-300 hover:border-gold"}`}>{t.done ? "✓" : ""}</button>
                    </form>
                    <div className="flex-1">
                      <p className={`text-sm ${t.done ? "line-through text-stone-300" : ""}`}>{t.title}</p>
                      <p className="text-[11px] text-stone-400">{t.frequency}{t.cost != null && ` · ${usd(t.cost)} each time`}</p>
                    </div>
                    {budgetAccess && t.cost ? <form action={logTaskCost}><input type="hidden" name="id" value={t.id} /><button className="btn-ghost !py-0.5 !px-2 text-[11px] !border !border-stone-200">Log cost</button></form> : null}
                    <form action={deleteHomeTask}>
                      <input type="hidden" name="id" value={t.id} />
                      <button aria-label="Delete task" className="text-stone-300 hover:text-rose-500 text-sm cursor-pointer">✕</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {tasks.length === 0 && <p className="text-sm text-stone-400">No tasks yet. Add your first one above.</p>}
      </section>

      <section className="space-y-6">
        <h2 className="font-serif text-2xl font-bold">Home catalog</h2>
        <form action={addCatalogItem} className="card p-6 grid md:grid-cols-[1fr_170px_120px_130px_auto] gap-3">
          <input name="name" required placeholder="e.g. Standing desk" className="field" />
          <select name="category" className="field">{catalogCategories.map(c => <option key={c}>{c}</option>)}</select>
          <select name="type" className="field"><option value="have">Have</option><option value="want">Want</option></select>
          <input name="price" type="number" min={0} step="any" placeholder="Price ($)" className="field" />
          <button className="btn">Add item</button>
        </form>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {catalogCategories.filter(c => items.some(i => i.category === c)).map(cat => (
            <div key={cat} className="card p-6">
              <h3 className="label mb-4">{cat}</h3>
              {(["have", "want"] as const).map(type => {
                const list = items.filter(i => i.category === cat && i.type === type);
                if (!list.length) return null;
                return (
                  <div key={type} className="mb-4 last:mb-0">
                    <p className={`text-[10px] font-bold uppercase tracking-widest mb-2 ${type === "have" ? "text-indigo-400" : "text-emerald-500"}`}>{type === "have" ? "Have" : "Wants"}</p>
                    <ul className="space-y-2">
                      {list.map(i => (
                        <li key={i.id} className="flex items-center justify-between text-sm bg-stone-50 rounded-xl px-3 py-2">
                          <span>{i.name}{i.price != null && <span className="text-stone-400"> · {usd(i.price)}</span>}</span>
                          {budgetAccess && type === "want" && i.price ? <form action={buyCatalogItem}><input type="hidden" name="id" value={i.id} /><button className="text-[11px] font-semibold text-gold cursor-pointer">Bought it</button></form> : null}
                          <form action={deleteCatalogItem}>
                            <input type="hidden" name="id" value={i.id} />
                            <button aria-label="Delete item" className="text-stone-300 hover:text-rose-500 cursor-pointer">✕</button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
