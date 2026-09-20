import Link from "next/link";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { HOUSE_STAGES } from "@/lib/house-template";
import { addTask, deleteTask, setDueDate, toggleTask } from "./actions";

// First visit: copy the template pipeline into this user's own editable task list.
async function ensureTasks(userId: string) {
  if (await db.houseTask.count({ where: { userId } })) return;
  let sort = 0;
  await db.houseTask.createMany({
    data: HOUSE_STAGES.flatMap(s => s.tasks.map(title => ({ userId, stage: s.key, title, sort: sort++ }))),
  });
}

export default async function HousePage() {
  const user = await requireProduct("house");
  await ensureTasks(user.id);
  const tasks = await db.houseTask.findMany({ where: { userId: user.id }, orderBy: { sort: "asc" } });
  const doneCount = tasks.filter(t => t.done).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const next = tasks.find(t => !t.done);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-bold mb-2">Get The House</h1>
        <p className="text-stone-500">Your pipeline from first offer to closing day.</p>
      </div>

      <div className="card p-6 flex items-center justify-between gap-4 flex-wrap">
        <div><p className="font-semibold">Decision matrix</p><p className="text-sm text-stone-500">Say what you value, score each house against it, and let the weighted total show your best fit.</p></div>
        <Link href="/app/house/matrix" className="btn-gold">Open the matrix</Link>
      </div>

      <div className="card p-8">
        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="label mb-1">Up next</p>
            <p className="font-semibold">{next ? next.title : "Every step is complete. Welcome home."}</p>
          </div>
          <p className="font-serif text-3xl font-bold">{pct}%</p>
        </div>
        <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
          <div className="h-full bg-gold transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {HOUSE_STAGES.map((stage, i) => {
        const stageTasks = tasks.filter(t => t.stage === stage.key);
        const stageDone = stageTasks.length > 0 && stageTasks.every(t => t.done);
        return (
          <section key={stage.key} className="card p-8">
            <div className="flex items-start justify-between gap-4 mb-1">
              <div>
                <p className="label text-gold mb-1">Stage {i + 1}</p>
                <h2 className="font-serif text-2xl font-bold">{stage.title}</h2>
              </div>
              {stageDone && <span className="text-xs font-semibold text-emerald-600">Complete</span>}
            </div>
            {stage.dependsOn && (
              <p className="text-xs text-amber-800 bg-amber-50 rounded-xl px-4 py-2 mt-3">Before you start: {stage.dependsOn}</p>
            )}
            <ul className="mt-6 divide-y divide-stone-100">
              {stageTasks.map(t => (
                <li key={t.id} className="py-3 flex items-center gap-4 flex-wrap">
                  <form action={toggleTask}>
                    <input type="hidden" name="id" value={t.id} />
                    <button aria-label={t.done ? "Mark not done" : "Mark done"} className={`w-6 h-6 rounded-md border-2 flex items-center justify-center text-white text-xs cursor-pointer ${t.done ? "bg-emerald-500 border-emerald-500" : "border-stone-300 hover:border-gold"}`}>
                      {t.done ? "✓" : ""}
                    </button>
                  </form>
                  <span className={`flex-1 text-sm ${t.done ? "line-through text-stone-300" : ""}`}>{t.title}</span>
                  <form action={setDueDate} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={t.id} />
                    <input type="date" name="dueDate" defaultValue={t.dueDate ?? ""} className="text-xs px-2 py-1 rounded-lg bg-stone-50 border border-stone-200" />
                    <button className="btn-ghost !py-1 !px-2 text-xs">Set</button>
                  </form>
                  <form action={deleteTask}>
                    <input type="hidden" name="id" value={t.id} />
                    <button aria-label="Delete task" className="text-stone-300 hover:text-rose-500 text-sm cursor-pointer">✕</button>
                  </form>
                </li>
              ))}
            </ul>
            <form action={addTask} className="mt-4 flex gap-2">
              <input type="hidden" name="stage" value={stage.key} />
              <input name="title" placeholder="Add your own step..." className="field" />
              <button className="btn">Add</button>
            </form>
          </section>
        );
      })}
    </div>
  );
}
