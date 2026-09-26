import Link from "next/link";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { createLease } from "./actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const STATUS_LABEL: Record<string, string> = { draft: "Draft", sent: "Awaiting signatures", executed: "Signed", voided: "Voided" };
const STATUS_COLOR: Record<string, string> = { draft: "text-stone-400", sent: "text-amber-600", executed: "text-emerald-600", voided: "text-stone-300" };

export default async function LeaseListPage() {
  const user = await requireProduct("business");
  const [properties, leases] = await Promise.all([
    db.property.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    db.lease.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { property: true } }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/app/business" className="text-xs text-stone-400 hover:text-ink">← House Hacking Business</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Leases</h1>
        <p className="text-stone-500 max-w-2xl">Build a lease with the clauses you want, then send it for e-signature. Both signatures are timestamped and recorded, so you have a real audit trail.</p>
      </div>

      {properties.length === 0 ? (
        <p className="card p-6 text-sm text-stone-500">Add a property in House Hacking Business first, then come back to create its lease.</p>
      ) : (
        <form action={createLease} className="card p-6 flex items-end gap-3 flex-wrap">
          <label className="block flex-1 min-w-48"><span className="label block mb-1">Property</span>
            <select name="propertyId" className="field">{properties.map(p => <option key={p.id} value={p.id}>{p.name}{p.address ? ` · ${p.address}` : ""}</option>)}</select>
          </label>
          <button className="btn-gold">Start a new lease</button>
        </form>
      )}

      {leases.length === 0 ? <p className="text-sm text-stone-500">No leases yet.</p> : (
        <ul className="space-y-3">
          {leases.map(l => (
            <li key={l.id} className="card p-5 flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="font-semibold">{l.property.name}{l.unit ? ` · ${l.unit}` : ""}</p>
                <p className="text-sm text-stone-500">{l.tenantName || "No tenant name yet"} · {l.rentAmount ? money(l.rentAmount) + "/mo" : "Rent not set"}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className={`text-sm font-semibold ${STATUS_COLOR[l.status]}`}>{STATUS_LABEL[l.status]}</span>
                <Link href={`/app/business/lease/${l.id}`} className="btn-ghost !border !border-stone-200">Open</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-stone-400 leading-relaxed">Education and organization only, not legal advice. This handles the electronic-signature mechanics (consent, timestamp, IP address, a hash tying each signature to the exact text). Landlord-tenant law, required disclosures and deposit rules vary by state and city, so have an attorney review the lease before you rely on it.</p>
    </div>
  );
}
