import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { COURSE_KEY, COURSE_PLAN, PRODUCTS, RENTER_KEY, RENTER_PLAN, isProduct } from "@/lib/products";
import { OFFERS, isOffer } from "@/lib/offers";
import { syncPayments } from "./actions";

const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const planName = (k: string | null) =>
  !k ? "—" : isProduct(k) ? PRODUCTS[k].name : k === COURSE_KEY ? COURSE_PLAN.name : k === RENTER_KEY ? RENTER_PLAN.name : isOffer(k) ? OFFERS[k].name : k;
const planPrice = (k: string) => (isProduct(k) ? PRODUCTS[k].price : k === COURSE_KEY ? COURSE_PLAN.price : k === RENTER_KEY ? RENTER_PLAN.price : 0);

const STATUS_STYLE: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700", active: "bg-emerald-50 text-emerald-700", trialing: "bg-sky-50 text-sky-700",
  failed: "bg-rose-50 text-rose-700", past_due: "bg-amber-50 text-amber-800", unpaid: "bg-rose-50 text-rose-700",
  refunded: "bg-stone-100 text-stone-600", partial_refund: "bg-stone-100 text-stone-600", canceled: "bg-stone-100 text-stone-500",
};
const Pill = ({ s }: { s: string }) => <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLE[s] ?? "bg-stone-100 text-stone-600"}`}>{s.replace("_", " ")}</span>;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireAdmin();
  const { msg } = await searchParams;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thirtyAgo = new Date(now.getTime() - 30 * 86_400_000);

  const [payments, subs, users] = await Promise.all([
    db.payment.findMany({ orderBy: { paidAt: "desc" }, take: 200, include: { user: { select: { email: true, name: true } } } }),
    db.subscription.findMany({ include: { user: { select: { email: true, name: true } } } }),
    db.user.findMany({
      where: { OR: [{ subscriptions: { some: {} } }, { purchases: { some: {} } }, { payments: { some: {} } }] },
      include: { subscriptions: true, payments: { where: { status: { in: ["paid", "partial_refund"] } } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const net = (p: { amount: number; refunded: number }) => p.amount - p.refunded;
  const collected = payments.filter(p => p.status === "paid" || p.status === "partial_refund");
  const thisMonth = collected.filter(p => p.paidAt >= monthStart).reduce((s, p) => s + net(p), 0);
  const allTime = collected.reduce((s, p) => s + net(p), 0);
  const failed = payments.filter(p => p.status === "failed" && p.paidAt >= thirtyAgo);
  const live = subs.filter(s => s.status === "active" || s.status === "trialing");
  const mrr = live.reduce((s, x) => s + planPrice(x.product), 0);
  const atRisk = subs.filter(s => s.status === "past_due" || s.status === "unpaid");

  const kpis = [
    ["Monthly recurring", `$${mrr.toLocaleString()}`, `${live.length} active subscription${live.length === 1 ? "" : "s"}`],
    ["Collected this month", usd(thisMonth), now.toLocaleDateString("en-US", { month: "long" })],
    ["Collected all time", usd(allTime), `${collected.length} payment${collected.length === 1 ? "" : "s"}`],
    ["Failed (30 days)", String(failed.length), atRisk.length ? `${atRisk.length} subscription${atRisk.length === 1 ? "" : "s"} past due` : "Nothing past due"],
  ] as const;

  return (
    <div className="space-y-10">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="label text-gold mb-1">Admin</p>
          <h1 className="font-serif text-4xl font-bold mb-2">Payments</h1>
          <p className="text-stone-500 max-w-2xl">Stripe charges subscribers automatically every month and retries failed cards. Every charge it reports shows up here.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <form action={syncPayments}><button className="btn">Sync from Stripe</button></form>
          <Link href="/app/admin/savings" className="btn-ghost !border !border-stone-200">Savings accounts</Link>
          <a href="https://dashboard.stripe.com/payments" target="_blank" rel="noopener noreferrer" className="btn-ghost !border !border-stone-200">Stripe dashboard ↗</a>
        </div>
      </div>
      {msg && <p className="card p-4 text-sm">{msg}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {kpis.map(([label, value, sub]) => (
          <div key={label} className="card p-6">
            <p className="label mb-2">{label}</p>
            <p className="font-serif text-2xl font-bold">{value}</p>
            <p className="text-xs text-stone-400 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {atRisk.length > 0 && (
        <section className="card p-6 border-amber-200">
          <h2 className="font-serif text-xl font-bold mb-1">Needs attention</h2>
          <p className="text-sm text-stone-500 mb-4">A renewal failed. Stripe is retrying, and the customer sees a banner asking them to update their card. They keep access until Stripe gives up and cancels.</p>
          <ul className="space-y-2 text-sm">
            {atRisk.map(s => <li key={s.id} className="flex items-center gap-3 flex-wrap"><Pill s={s.status} /><span className="font-semibold">{s.user.name || s.user.email}</span><span className="text-stone-400">{s.user.email}</span><span>{planName(s.product)}</span></li>)}
          </ul>
        </section>
      )}

      <section className="card p-6 md:p-8">
        <h2 className="font-serif text-2xl font-bold mb-4">Customers</h2>
        {users.length === 0 ? <p className="text-sm text-stone-500">No paying customers yet. If someone already paid, click <b>Sync from Stripe</b>.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead><tr className="text-left label"><th className="pb-3 pr-3">Customer</th><th className="pb-3 pr-3">Plans</th><th className="pb-3 pr-3 text-right">Paid to date</th><th className="pb-3 pr-3">Last payment</th><th className="pb-3">Joined</th></tr></thead>
              <tbody className="divide-y divide-stone-100">
                {users.map(u => {
                  const last = u.payments.reduce<Date | null>((m, p) => (!m || p.paidAt > m ? p.paidAt : m), null);
                  return (
                    <tr key={u.id}>
                      <td className="py-3 pr-3"><span className="font-semibold block">{u.name || "—"}</span><span className="text-xs text-stone-400">{u.email}</span></td>
                      <td className="py-3 pr-3"><div className="flex flex-col gap-1">{u.subscriptions.map(s => <span key={s.id} className="flex items-center gap-2">{planName(s.product)} <Pill s={s.status} /></span>)}{u.subscriptions.length === 0 && <span className="text-stone-400">One-time</span>}</div></td>
                      <td className="py-3 pr-3 text-right font-semibold">{usd(u.payments.reduce((s, p) => s + net(p), 0))}</td>
                      <td className="py-3 pr-3">{last ? day(last) : "—"}</td>
                      <td className="py-3">{day(u.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card p-6 md:p-8">
        <h2 className="font-serif text-2xl font-bold mb-4">Payment history</h2>
        {payments.length === 0 ? <p className="text-sm text-stone-500">No payments recorded yet. New ones arrive through the Stripe webhook; use <b>Sync from Stripe</b> to pull in older ones.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead><tr className="text-left label"><th className="pb-3 pr-3">Date</th><th className="pb-3 pr-3">Customer</th><th className="pb-3 pr-3">For</th><th className="pb-3 pr-3 text-right">Amount</th><th className="pb-3 pr-3">Status</th><th className="pb-3" /></tr></thead>
              <tbody className="divide-y divide-stone-100">
                {payments.map(p => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{day(p.paidAt)}</td>
                    <td className="py-2.5 pr-3">{p.user?.name || p.user?.email || p.email || "Unknown"}</td>
                    <td className="py-2.5 pr-3">{planName(p.product)}<span className="block text-[11px] text-stone-400">{p.kind === "one_time" ? "One-time" : "Monthly"}</span></td>
                    <td className="py-2.5 pr-3 text-right font-semibold">{usd(p.amount)}{p.refunded > 0 && <span className="block text-[11px] font-normal text-stone-400">−{usd(p.refunded)} refunded</span>}</td>
                    <td className="py-2.5 pr-3"><Pill s={p.status} /></td>
                    <td className="py-2.5 text-right">{p.paymentIntentId && <a href={`https://dashboard.stripe.com/payments/${p.paymentIntentId}`} target="_blank" rel="noopener noreferrer" className="text-xs text-stone-400 hover:text-ink underline">Stripe ↗</a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
