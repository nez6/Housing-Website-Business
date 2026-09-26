import Link from "next/link";
import { PATHS, unlockHref, type PathKey } from "@/lib/paths";
import { pathStatus } from "@/lib/path-status";

// The ordered steps of one path, with what's open, what's locked and what's done.
export async function PathHub({ userId, pathKey }: { userId: string; pathKey: PathKey }) {
  const path = PATHS[pathKey];
  const { steps, completed, next } = await pathStatus(userId, pathKey);
  return (
    <section>
      <div className="flex items-end justify-between gap-4 flex-wrap mb-4">
        <div><p className="label text-gold mb-1">{path.short}</p><h2 className="font-serif text-2xl font-bold">{path.label}</h2><p className="text-sm text-stone-500">{path.goal}</p></div>
        <p className="text-sm text-stone-500 whitespace-nowrap">{completed} of {steps.length} steps done</p>
      </div>
      <div className="h-2 bg-stone-100 rounded-full overflow-hidden mb-5"><div className="h-full bg-gold" style={{ width: `${(completed / steps.length) * 100}%` }} /></div>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.key} className={`card p-5 flex items-start gap-5 flex-wrap ${s.key === next?.key ? "ring-2 ring-gold/50" : ""}`}>
            <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${s.done ? "bg-emerald-500 text-white" : "border-2 border-stone-200 text-stone-400"}`}>{s.done ? "✓" : i + 1}</span>
            <div className="flex-1 min-w-56">
              <p className="font-semibold">{s.title}{s.key === next?.key && <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-gold">Next</span>}</p>
              <p className="text-sm text-stone-500">{s.body}</p>
            </div>
            <div className="flex gap-2 flex-wrap items-center">
              {s.unlocked ? s.links.map(l => <Link key={l.href} href={l.href} className="btn-ghost !border !border-stone-200 !py-1.5 text-xs">{l.label} →</Link>) : <Link href={unlockHref(s.need)} className="btn-ghost !border !border-amber-200 !text-amber-800 !py-1.5 text-xs">Unlock this step →</Link>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
