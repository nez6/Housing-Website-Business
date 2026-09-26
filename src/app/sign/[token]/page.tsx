import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ESIGN_DISCLOSURE } from "@/lib/esign";
import { tenantSign } from "../actions";

export const metadata = { title: "Sign your lease" };

export default async function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lease = await db.lease.findUnique({ where: { signToken: token }, include: { property: true, signatures: true } });
  if (!lease || lease.status === "draft") notFound();

  const tenantSigned = lease.signatures.find(s => s.role === "tenant");
  const landlordSigned = lease.signatures.find(s => s.role === "landlord");

  return (
    <main className="max-w-2xl mx-auto px-6 py-16 space-y-8">
      <div>
        <p className="label text-gold mb-2">Lease for signature</p>
        <h1 className="font-serif text-3xl font-bold mb-1">{lease.property.name}{lease.unit ? ` · ${lease.unit}` : ""}</h1>
        <p className="text-stone-500">Tenant: {lease.tenantName}</p>
      </div>

      {lease.status === "voided" ? (
        <p className="card p-6 text-sm text-stone-500">This lease was voided by the landlord and can no longer be signed.</p>
      ) : (
        <>
          <section className="card p-6">
            <h2 className="font-serif text-xl font-bold mb-3">The lease</h2>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed bg-stone-50 rounded-2xl p-5 border border-stone-200 font-mono max-h-96 overflow-y-auto">{lease.signedText}</pre>
          </section>

          <section className="card p-6">
            <p className="font-semibold mb-1">Landlord: {landlordSigned ? `✓ signed by ${landlordSigned.name}` : "hasn't signed yet"}</p>
            <div className="border-t border-stone-100 mt-4 pt-4">
              <p className="font-semibold mb-2">Your signature</p>
              {tenantSigned ? (
                <p className="text-sm text-emerald-700">You signed as {tenantSigned.name} on {tenantSigned.signedAt.toLocaleString()}. Keep this link, or a printed copy of this page, as your record.</p>
              ) : (
                <form action={tenantSign} className="space-y-4">
                  <input type="hidden" name="token" value={token} />
                  <div className="rounded-2xl bg-amber-50 p-4 space-y-1.5">
                    {ESIGN_DISCLOSURE.map(l => <p key={l} className="text-xs text-amber-900">{l}</p>)}
                  </div>
                  <input name="name" required placeholder="Type your full legal name" className="field" />
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="consent" required className="mt-1 accent-[#b8893a]" /> I consent to sign this lease electronically and intend this as my signature.</label>
                  <button className="btn-gold">Sign the lease</button>
                </form>
              )}
            </div>
          </section>

          {lease.status === "executed" && <p className="text-sm bg-emerald-50 text-emerald-800 rounded-xl px-4 py-3">Fully signed by both parties. This page is your record; save or print it.</p>}
        </>
      )}
      <p className="text-xs text-stone-400 leading-relaxed">This page is provided by the landlord's software, not a law firm, and is not legal advice. If anything about this lease is unclear, ask the landlord before you sign, or have your own attorney review it.</p>
    </main>
  );
}
