import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { OFFERS, isOffer, monthlyAllFive, monthsToBreakEven, offerPrice } from "@/lib/offers";
import { PROGRAM_DISCLAIMER } from "@/lib/program";
import { db } from "@/lib/db";
import { foundersSeatsLeft } from "@/lib/founders";
import { FOUNDERS_SEATS } from "@/lib/offers";

export default async function BuyPage({ params }: { params: Promise<{ offer: string }> }) {
  const { offer } = await params;
  if (!isOffer(offer)) notFound();
  const user = await requireUser();
  // Already own it? Send them to what they bought.
  const owned = await db.purchase.findFirst({ where: { userId: user.id, status: "paid", ...(offer === "program" ? { offer: "program" } : {}) } });
  if (owned) redirect(offer === "program" ? "/app/program" : "/app");
  const o = OFFERS[offer];
  const seatsLeft = offer === "lifetime" ? await foundersSeatsLeft() : null;
  const soldOut = seatsLeft === 0;

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/app" className="text-xs text-stone-400 hover:text-ink">← Dashboard</Link>
      <div className="card p-10 mt-4">
        <p className="label text-gold mb-2">{seatsLeft === null ? "One-time payment" : `Founders Deal · ${seatsLeft} of ${FOUNDERS_SEATS} seats left`}</p>
        <h1 className="font-serif text-4xl font-bold mb-2">{o.name}</h1>
        <p className="text-stone-500 mb-6">{o.tagline}</p>
        <p className="font-serif text-5xl font-bold mb-1">{offerPrice(offer)}</p>
        <p className="text-sm text-stone-400 mb-8">Pay once. No subscription.</p>
        <ul className="space-y-3 mb-8">
          {o.includes.map(i => <li key={i} className="flex gap-3"><span className="text-gold">✓</span>{i}</li>)}
        </ul>
        {offer === "lifetime" && (
          <p className="text-xs bg-stone-50 rounded-xl px-4 py-3 text-stone-600 mb-8">Buying the five tools separately would be ${monthlyAllFive} a month, so this pays for itself in about {monthsToBreakEven} months.</p>
        )}
        {soldOut ? (
          <p className="text-sm bg-stone-50 rounded-xl px-4 py-3 text-stone-600">All {FOUNDERS_SEATS} Founders Deal seats are taken. You can still subscribe to any tool monthly from your dashboard.</p>
        ) : (
          <form action="/api/billing/checkout" method="POST">
            <input type="hidden" name="offer" value={offer} />
            <button className="btn-gold w-full">Continue to secure checkout</button>
          </form>
        )}
        <p className="text-[11px] text-stone-500 mt-6 leading-relaxed">By continuing you agree to the <Link href="/terms" className="underline">Terms of Service</Link> and the <Link href="/refunds" className="underline">Refund Policy</Link>. Founders Deal seats are limited to 10.</p>
        <p className="text-[11px] text-stone-400 mt-3 leading-relaxed">{offer === "program" ? PROGRAM_DISCLAIMER : "Educational tools only. Not legal, tax, financial or real estate brokerage advice."}</p>
      </div>
    </div>
  );
}
