import Link from "next/link";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/entitlements";
import { DIMENSIONS } from "@/lib/wellness";
import { addVisionItem, deleteVisionItem, saveVision, toggleVisionItem } from "./actions";

export default async function VisionPage() {
  const user = await requireRenter();
  const [profile, items] = await Promise.all([
    db.renterProfile.findUnique({ where: { userId: user.id } }),
    db.visionItem.findMany({ where: { userId: user.id }, orderBy: [{ done: "asc" }, { targetDate: "asc" }, { createdAt: "asc" }] }),
  ]);
  const doneCount = items.filter(i => i.done).length;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Link href="/app/renter" className="text-xs text-stone-400 hover:text-ink">← Renter to Homeowner</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Dream vision</h1>
        <p className="text-stone-500 max-w-2xl">Owning a home is a means, not the goal. Write the life you want, across all nine dimensions of wellness, and give each goal a date.</p>
      </div>

      <form action={saveVision} className="card p-8">
        <h2 className="font-serif text-2xl font-bold mb-1">Your dream life, in a paragraph</h2>
        <p className="text-sm text-stone-500 mb-4">Where do you live, who is around you, how do your days feel? Write it as if it&apos;s already true.</p>
        <textarea name="vision" defaultValue={profile?.vision ?? ""} rows={5} maxLength={2000} className="field" placeholder="In five years I wake up in a home that..." />
        <button className="btn mt-4">Save my vision</button>
      </form>

      <form action={addVisionItem} className="card p-6 grid md:grid-cols-[170px_1fr_1fr_150px_auto] gap-3">
        <select name="dimension" className="field">{DIMENSIONS.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}</select>
        <input name="title" required maxLength={160} placeholder="A goal, e.g. Run a half marathon" className="field" />
        <input name="why" maxLength={300} placeholder="Why it matters (optional)" className="field" />
        <input name="targetDate" type="date" className="field" />
        <button className="btn">Add goal</button>
      </form>

      {items.length > 0 && <p className="text-sm text-stone-500">{doneCount} of {items.length} goals reached.</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {DIMENSIONS.map(d => {
          const mine = items.filter(i => i.dimension === d.key);
          return (
            <section key={d.key} className="card p-6">
              <p className="font-semibold">{d.label}</p>
              <p className="text-xs text-stone-400 mb-3">{d.prompt}</p>
              {mine.length === 0 ? <p className="text-sm text-stone-300">No goals yet.</p> : (
                <ul className="space-y-2">
                  {mine.map(i => (
                    <li key={i.id} className="flex items-start gap-3">
                      <form action={toggleVisionItem}><input type="hidden" name="id" value={i.id} /><button aria-label={i.done ? "Mark not done" : "Mark done"} className={`w-5 h-5 mt-0.5 rounded-md border-2 text-white text-[10px] flex items-center justify-center cursor-pointer ${i.done ? "bg-emerald-500 border-emerald-500" : "border-stone-300 hover:border-gold"}`}>{i.done ? "✓" : ""}</button></form>
                      <div className="flex-1 min-w-0"><p className={`text-sm ${i.done ? "line-through text-stone-300" : ""}`}>{i.title}</p>{(i.why || i.targetDate) && <p className="text-xs text-stone-400">{[i.targetDate, i.why].filter(Boolean).join(" · ")}</p>}</div>
                      <form action={deleteVisionItem}><input type="hidden" name="id" value={i.id} /><button aria-label="Delete goal" className="text-stone-300 hover:text-rose-500 text-sm cursor-pointer">✕</button></form>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
