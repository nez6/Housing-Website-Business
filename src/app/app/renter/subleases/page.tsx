import Link from "next/link";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/entitlements";
import { CHECKLIST, PERMISSIONS, parseChecks } from "@/lib/sublease";
import { addSublease, deleteSublease, saveSettings, toggleCheck, toggleFlag, togglePaid } from "./actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const Pill = ({ on, label }: { on: boolean; label: string }) => <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${on ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-500"}`}>{on ? "✓ " : ""}{label}</span>;

export default async function SubleasePage() {
  const user = await requireRenter();
  const month = new Date().toISOString().slice(0, 7);
  const [profile, rooms] = await Promise.all([
    db.renterProfile.findUnique({ where: { userId: user.id } }),
    db.sublease.findMany({ where: { userId: user.id }, orderBy: [{ active: "desc" }, { createdAt: "asc" }], include: { payments: { where: { month } } } }),
  ]);
  const checks = new Set(parseChecks(profile?.checks));
  const permission = profile?.landlordPermission ?? "not_asked";
  const leaseRent = profile?.leaseRent ?? 0;
  const active = rooms.filter(r => r.active);
  const income = active.reduce((s, r) => s + r.rent, 0);
  const collected = active.filter(r => r.payments.length).reduce((s, r) => s + r.rent, 0);
  const net = Math.max(leaseRent - income, 0);
  const ready = checks.size === CHECKLIST.length && permission === "approved";

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <Link href="/app/renter" className="text-xs text-stone-400 hover:text-ink">← Renter to Homeowner</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Sublease manager</h1>
        <p className="text-stone-500 max-w-2xl">Rent out a room the right way, keep track of who owes what, and see how much faster your down payment grows.</p>
        <p className="text-xs text-stone-400 mt-1">Rooms you rent here show in your <Link href="/app/budget" className="underline">Budget Planner</Link>, subtracted from your housing cost, the way roommate rent does in a budget sheet.</p>
      </div>

      <section className="card p-8">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-2">
          <div><p className="label text-gold mb-1">Step 1</p><h2 className="font-serif text-2xl font-bold">Before you sublet</h2></div>
          <Pill on={ready} label={ready ? "Ready to rent a room" : `${checks.size} of ${CHECKLIST.length} done`} />
        </div>
        <p className="text-sm bg-amber-50 text-amber-900 rounded-xl px-4 py-3 mb-5 leading-relaxed">Don&apos;t let anyone move in until your landlord has approved it in writing. Subletting without permission can be a lease violation and put your home and deposit at risk.</p>
        <form action={saveSettings} className="grid md:grid-cols-[1fr_1fr_1fr_auto] gap-3 mb-6 items-end">
          <label className="block"><span className="label block mb-1">Landlord permission</span><select name="landlordPermission" defaultValue={permission} className="field">{PERMISSIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="block"><span className="label block mb-1">My rent to my landlord ($/mo)</span><input name="leaseRent" type="number" min={0} step="any" defaultValue={leaseRent || ""} className="field" /></label>
          <label className="block"><span className="label block mb-1">My lease ends</span><input name="leaseEnd" type="date" defaultValue={profile?.leaseEnd ?? ""} className="field" /></label>
          <button className="btn">Save</button>
        </form>
        <ul className="space-y-3">
          {CHECKLIST.map(c => (
            <li key={c.key} className="flex items-start gap-3">
              <form action={toggleCheck}><input type="hidden" name="key" value={c.key} /><button aria-label={checks.has(c.key) ? "Mark not done" : "Mark done"} className={`w-6 h-6 rounded-md border-2 text-white text-xs flex items-center justify-center cursor-pointer ${checks.has(c.key) ? "bg-emerald-500 border-emerald-500" : "border-stone-300 hover:border-gold"}`}>{checks.has(c.key) ? "✓" : ""}</button></form>
              <div><p className={`text-sm font-medium ${checks.has(c.key) ? "line-through text-stone-300" : ""}`}>{c.label}</p><p className="text-xs text-stone-400">{c.detail}</p></div>
            </li>
          ))}
        </ul>
        <p className="text-xs text-stone-400 mt-5">Need paperwork? See the <Link href="/app/templates" className="underline">roommate agreement, move-in checklist and screening sheet</Link>.</p>
      </section>

      <section className="grid md:grid-cols-4 gap-4">
        {[["Sublease income", money(income), `${active.length} room${active.length === 1 ? "" : "s"} rented`], ["Collected this month", money(collected), `of ${money(income)}`], ["Your rent after roommates", leaseRent ? money(net) : "Enter your rent", leaseRent ? `instead of ${money(leaseRent)}` : ""], ["Extra saved per year", money(income * 12), "if you save all of it"]].map(([l, v, n]) => (
          <div key={l} className="card p-5"><p className="label mb-1">{l}</p><p className="font-serif text-2xl font-bold">{v}</p><p className="text-[11px] text-stone-400">{n}</p></div>
        ))}
      </section>

      <section className="space-y-4">
        <div><p className="label text-gold mb-1">Step 2</p><h2 className="font-serif text-2xl font-bold">Rooms and roommates</h2></div>
        <form action={addSublease} className="card p-6 space-y-3">
          <div className="grid md:grid-cols-[1fr_1fr_120px_120px] gap-3">
            <input name="room" required maxLength={80} placeholder="Room, e.g. Back bedroom" className="field" />
            <input name="tenantName" maxLength={80} placeholder="Roommate name (or leave blank if vacant)" className="field" />
            <input name="rent" type="number" min={1} step="any" required placeholder="Rent ($/mo)" className="field" />
            <input name="deposit" type="number" min={0} step="any" placeholder="Deposit ($)" className="field" />
          </div>
          <div className="grid md:grid-cols-[150px_150px_1fr_auto] gap-3">
            <input name="startDate" type="date" aria-label="Start date" className="field" />
            <input name="endDate" type="date" aria-label="End date" className="field" />
            <input name="notes" maxLength={300} placeholder="Notes: utilities split, quiet hours..." className="field" />
            <button className="btn">Add room</button>
          </div>
        </form>

        {rooms.length === 0 ? <p className="text-sm text-stone-500">No rooms yet. Finish the checklist above, then add your first room.</p> : (
          <div className="grid md:grid-cols-2 gap-4">
            {rooms.map(r => {
              const paid = r.payments.length > 0;
              return (
                <article key={r.id} className={`card p-6 ${r.active ? "" : "opacity-60"}`}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0"><h3 className="font-serif text-xl font-bold truncate">{r.room}</h3><p className="text-sm text-stone-500">{r.tenantName || "Vacant"}{(r.startDate || r.endDate) && <span className="text-stone-400"> · {[r.startDate, r.endDate].filter(Boolean).join(" to ")}</span>}</p></div>
                    <p className="font-serif text-2xl font-bold shrink-0">{money(r.rent)}<span className="text-xs font-sans font-normal text-stone-400">/mo</span></p>
                  </div>
                  <div className="flex gap-2 flex-wrap mb-4">
                    <form action={toggleFlag}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="field" value="agreementSigned" /><button className="cursor-pointer"><Pill on={r.agreementSigned} label="Agreement signed" /></button></form>
                    <form action={toggleFlag}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="field" value="depositPaid" /><button className="cursor-pointer"><Pill on={r.depositPaid} label={`Deposit${r.deposit ? ` ${money(r.deposit)}` : ""} paid`} /></button></form>
                  </div>
                  {r.notes && <p className="text-xs text-stone-500 mb-3">{r.notes}</p>}
                  <div className="flex items-center gap-3 flex-wrap">
                    {r.active && <form action={togglePaid}><input type="hidden" name="id" value={r.id} /><button className={paid ? "btn-ghost !border !border-emerald-300 !text-emerald-700 !py-1.5 text-xs" : "btn-gold !py-1.5 text-xs"}>{paid ? "✓ Paid this month (undo)" : "Mark paid this month"}</button></form>}
                    <form action={toggleFlag}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="field" value="active" /><button className="btn-ghost !py-1.5 text-xs">{r.active ? "End sublease" : "Reactivate"}</button></form>
                    <form action={deleteSublease} className="ml-auto"><input type="hidden" name="id" value={r.id} /><button aria-label={`Delete ${r.room}`} className="text-stone-300 hover:text-rose-500 text-sm cursor-pointer">✕</button></form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <p className="text-xs text-stone-400 leading-relaxed">Education and organization only. Not legal advice. Sublease, roommate, deposit and fair housing rules vary by state and city, so check your lease and local rules and talk to a licensed professional.</p>
    </div>
  );
}
