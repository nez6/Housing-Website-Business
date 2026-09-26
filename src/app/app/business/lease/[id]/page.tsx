import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { CLAUSE_META, parseClauses } from "@/lib/lease";
import { landlordSign, saveLease, sendForSignature, voidLease } from "../actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

export default async function LeaseEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireProduct("business");
  const { id } = await params;
  const lease = await db.lease.findFirst({ where: { id, userId: user.id }, include: { property: true, signatures: true } });
  if (!lease) notFound();
  const clauses = parseClauses(lease.clauses);
  const editable = lease.status === "draft";
  const landlordSigned = lease.signatures.find(s => s.role === "landlord");
  const tenantSigned = lease.signatures.find(s => s.role === "tenant");
  const signUrl = `${process.env.APP_URL || ""}/sign/${lease.signToken}`;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <Link href="/app/business/lease" className="text-xs text-stone-400 hover:text-ink">← Leases</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-1">{lease.property.name}{lease.unit ? ` · ${lease.unit}` : ""}</h1>
        <p className="text-stone-500">Status: <span className="font-semibold capitalize">{lease.status === "sent" ? "Awaiting signatures" : lease.status}</span></p>
      </div>

      {lease.status === "voided" && <p className="card p-4 text-sm bg-stone-50 text-stone-500">This lease was voided. Start a new one from the <Link href="/app/business/lease" className="underline">leases list</Link>.</p>}

      {editable ? (
        <form action={saveLease} className="space-y-6">
          <input type="hidden" name="id" value={lease.id} />
          <section className="card p-6 space-y-3">
            <h2 className="font-serif text-xl font-bold">Basic terms</h2>
            <div className="grid md:grid-cols-2 gap-3">
              <input name="unit" defaultValue={lease.unit} placeholder="Unit (optional, e.g. Back bedroom)" className="field" />
              <input name="landlordName" required defaultValue={lease.landlordName || (user.name ?? "")} placeholder="Landlord name" className="field" />
              <input name="tenantName" required defaultValue={lease.tenantName} placeholder="Tenant name" className="field" />
              <input name="tenantEmail" type="email" defaultValue={lease.tenantEmail ?? ""} placeholder="Tenant email (to send the sign link)" className="field" />
              <input name="rentAmount" type="number" min={0} step="any" required defaultValue={lease.rentAmount || ""} placeholder="Monthly rent ($)" className="field" />
              <input name="dueDay" type="number" min={1} max={28} defaultValue={lease.dueDay} placeholder="Rent due day" className="field" />
              <input name="lateFeeAmount" type="number" min={0} step="any" defaultValue={lease.lateFeeAmount || ""} placeholder="Late fee ($, optional)" className="field" />
              <input name="lateFeeGraceDays" type="number" min={0} defaultValue={lease.lateFeeGraceDays} placeholder="Grace period (days)" className="field" />
              <input name="depositAmount" type="number" min={0} step="any" defaultValue={lease.depositAmount || ""} placeholder="Security deposit ($)" className="field" />
              <input name="utilitiesIncluded" defaultValue={lease.utilitiesIncluded} placeholder="Utilities landlord covers (optional)" className="field" />
              <input name="termStart" type="date" defaultValue={lease.termStart ?? ""} className="field" aria-label="Lease start date" />
              <input name="termEnd" type="date" defaultValue={lease.termEnd ?? ""} className="field" aria-label="Lease end date (blank = month to month)" />
            </div>
          </section>

          <section className="card p-6 space-y-5">
            <h2 className="font-serif text-xl font-bold">Recommended clauses</h2>
            {CLAUSE_META.map(c => (
              <div key={c.key} className="border-t border-stone-100 pt-4 first:border-0 first:pt-0">
                <label className="flex items-start gap-3 cursor-pointer mb-3">
                  <input type="checkbox" name={`${c.key}_on`} defaultChecked={clauses[c.key].on} className="mt-1 accent-[#b8893a]" />
                  <span><span className="font-semibold block">{c.label}</span><span className="text-xs text-stone-400">{c.blurb}</span></span>
                </label>
                {c.key === "quietHours" && <div className="grid grid-cols-2 gap-3 pl-7"><input name="quietStart" defaultValue={clauses.quietHours.start} placeholder="Start, e.g. 10:00 PM" className="field" /><input name="quietEnd" defaultValue={clauses.quietHours.end} placeholder="End, e.g. 7:00 AM" className="field" /></div>}
                {c.key === "keyAccess" && <div className="grid grid-cols-3 gap-3 pl-7"><input name="keysIssued" type="number" min={1} defaultValue={clauses.keyAccess.keysIssued} placeholder="Keys issued" className="field" /><input name="replacementCost" type="number" min={0} defaultValue={clauses.keyAccess.replacementCost} placeholder="Lost key cost ($)" className="field" /><input name="entryNotice" type="number" min={0} defaultValue={clauses.keyAccess.entryNotice} placeholder="Entry notice (hrs)" className="field" /></div>}
                {c.key === "petPolicy" && <div className="pl-7 space-y-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="petsAllowed" defaultChecked={clauses.petPolicy.allowed} className="accent-[#b8893a]" /> Pets allowed</label><div className="grid grid-cols-2 gap-3"><input name="petDeposit" type="number" min={0} defaultValue={clauses.petPolicy.deposit || ""} placeholder="Pet deposit ($)" className="field" /><input name="petRestrictions" defaultValue={clauses.petPolicy.restrictions} placeholder="Restrictions, e.g. under 30 lbs" className="field" /></div></div>}
                {c.key === "guestRules" && <div className="pl-7 space-y-2"><input name="maxNights" type="number" min={1} defaultValue={clauses.guestRules.maxNights} placeholder="Max consecutive nights" className="field !w-40" /><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="guestNotice" defaultChecked={clauses.guestRules.noticeRequired} className="accent-[#b8893a]" /> Longer stays need advance notice</label></div>}
                {c.key === "hoaRules" && <textarea name="hoaText" defaultValue={clauses.hoaRules.text} placeholder="HOA name and key rules (optional)" rows={2} className="field ml-7 w-[calc(100%-1.75rem)]" />}
                {c.key === "maintenance" && <textarea name="maintenanceText" defaultValue={clauses.maintenance.text} rows={3} className="field ml-7 w-[calc(100%-1.75rem)]" />}
              </div>
            ))}
          </section>
          <button className="btn-gold">Save draft</button>
        </form>
      ) : (
        <section className="card p-6">
          <h2 className="font-serif text-xl font-bold mb-3">The lease</h2>
          <pre className="whitespace-pre-wrap text-sm leading-relaxed bg-stone-50 rounded-2xl p-5 border border-stone-200 font-mono">{lease.signedText}</pre>
        </section>
      )}

      {editable && (
        <section className="card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="font-semibold">Ready to send?</p><p className="text-sm text-stone-500">This freezes the text above. Editing locks until you void it and start over.</p></div>
          <form action={sendForSignature}><input type="hidden" name="id" value={lease.id} /><button className="btn-gold">Send for signature</button></form>
        </section>
      )}

      {!editable && lease.status !== "voided" && (
        <section className="card p-6 space-y-5">
          <h2 className="font-serif text-xl font-bold">Signatures</h2>

          <div className="rounded-2xl bg-stone-50 p-5">
            <p className="font-semibold mb-1">Landlord {landlordSigned ? "✓ signed" : "· not yet signed"}</p>
            {landlordSigned ? (
              <p className="text-xs text-stone-400">{landlordSigned.name}, {landlordSigned.signedAt.toLocaleString()}, from {landlordSigned.ipAddress ?? "unknown IP"}</p>
            ) : (
              <form action={landlordSign} className="space-y-3 mt-2">
                <input type="hidden" name="id" value={lease.id} />
                <p className="text-xs text-stone-500 leading-relaxed">By signing, you agree to use an electronic signature for this lease, and that it's as binding as a handwritten one. The full text is above; save or print it for your own records.</p>
                <input name="name" required defaultValue={lease.landlordName} placeholder="Type your full legal name" className="field" />
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="consent" required className="mt-1 accent-[#b8893a]" /> I consent to sign this lease electronically and intend this as my signature.</label>
                <button className="btn-gold">Sign as landlord</button>
              </form>
            )}
          </div>

          <div className="rounded-2xl bg-stone-50 p-5">
            <p className="font-semibold mb-1">Tenant {tenantSigned ? "✓ signed" : "· not yet signed"}</p>
            {tenantSigned ? (
              <p className="text-xs text-stone-400">{tenantSigned.name}, {tenantSigned.signedAt.toLocaleString()}, from {tenantSigned.ipAddress ?? "unknown IP"}</p>
            ) : (
              <>
                <p className="text-sm text-stone-600 mb-3">Send this link to {lease.tenantName || "your tenant"}. There's no email sending built in yet, so copy it and send it yourself.</p>
                <div className="flex gap-2 flex-wrap items-center">
                  <code className="text-xs bg-white rounded-lg px-3 py-2 border border-stone-200 break-all">{signUrl}</code>
                  {lease.tenantEmail && <a href={`mailto:${lease.tenantEmail}?subject=${encodeURIComponent("Your lease, ready to sign")}&body=${encodeURIComponent(`Please review and sign your lease here: ${signUrl}`)}`} className="btn-ghost !border !border-stone-200 text-xs">Open in email</a>}
                </div>
              </>
            )}
          </div>

          {lease.status === "executed" && <p className="text-sm bg-emerald-50 text-emerald-800 rounded-xl px-4 py-3">Fully signed. Both parties can view this page any time as the record of signing.</p>}
        </section>
      )}

      {editable && (
        <form action={voidLease}><input type="hidden" name="id" value={lease.id} /><button className="text-xs text-stone-400 hover:text-rose-500">Delete this draft</button></form>
      )}
      {!editable && lease.status !== "voided" && (
        <form action={voidLease}><input type="hidden" name="id" value={lease.id} /><button className="text-xs text-stone-400 hover:text-rose-500">Void this lease</button></form>
      )}
      <p className="text-xs text-stone-400 leading-relaxed">Education and organization only, not legal advice. This implements the electronic-signature mechanics that federal E-SIGN and state UETA law generally require: informed consent, a timestamp, an IP address, and a hash tying each signature to the exact text shown. It does not guarantee the lease's own terms comply with your state's landlord-tenant law (required disclosures, notice periods, deposit limits, and more all vary), so have an attorney review it before you rely on it.</p>
    </div>
  );
}
