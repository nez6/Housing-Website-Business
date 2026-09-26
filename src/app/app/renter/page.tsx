import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasRenter } from "@/lib/entitlements";
import { RENTER_PLAN } from "@/lib/products";
import { prerequisites, startingTrack } from "@/lib/readiness";
import { SubscribeButton } from "@/components/SubscribeButton";
import { PathHub } from "@/components/PathHub";

const INCLUDED = [
  ["Budget tracker and plan", "Set your income, goals and home savings percent, and get your definition of ready."],
  ["Dream vision", "Write the life you're building across all nine dimensions of wellness, with dates."],
  ["Goal homes builder", "Add the homes you want, see the cost of each, and your date to be ready."],
  ["Sublease manager", "Rent out rooms the right way: permission checklist, subtenants, deposits and monthly rent."],
  ["Renter Playbook", "The step-by-step plan for house hacking your rental to save faster."],
];

export default async function RenterHub() {
  const user = await requireUser();
  if (!(await hasRenter(user.id))) {
    return (
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <p className="label text-gold mb-2">Path 1 · Renter to Homeowner</p>
          <h1 className="font-serif text-4xl font-bold mb-3">Rent today. Own tomorrow.</h1>
          <p className="text-lg text-stone-600 leading-relaxed">{RENTER_PLAN.tagline}</p>
        </div>
        <ul className="space-y-3">
          {INCLUDED.map(([t, d]) => <li key={t} className="card p-5"><p className="font-semibold">{t}</p><p className="text-sm text-stone-500">{d}</p></li>)}
        </ul>
        <div className="card p-8">
          <p className="font-serif text-4xl font-bold mb-1">${RENTER_PLAN.price}<span className="text-lg font-sans font-normal text-stone-400"> / month</span></p>
          <p className="text-sm text-stone-500 mb-5">Cancel anytime. Included free with the <Link href="/app/buy/lifetime" className="text-gold font-semibold">Founders Deal</Link> and the Program.</p>
          <SubscribeButton product="renter">Start Renter to Homeowner</SubscribeButton>
        </div>
        <PathHub userId={user.id} pathKey="renter" />
        <p className="text-xs text-stone-400 leading-relaxed">Education and organization tools. Not legal, tax, financial or real estate advice. Lease, subletting and roommate rules vary by state and city.</p>
      </div>
    );
  }

  const profile = await db.budgetProfile.findUnique({ where: { userId: user.id } });
  const track = profile ? startingTrack(prerequisites(profile)) : null;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <p className="label text-gold mb-2">Path 1</p>
        <h1 className="font-serif text-4xl font-bold mb-2">Renter to Homeowner</h1>
        <p className="text-stone-500 max-w-2xl">Five steps from renting to owning. Use the budget tracker every month to see how close you are.</p>
      </div>
      <PathHub userId={user.id} pathKey="renter" />
      {track === "buy" && (
        <div className="card p-6 bg-amber-50 border-amber-200"><p className="font-semibold">You&apos;ve met the prerequisites.</p><p className="text-sm text-stone-600 mb-3">You&apos;re ready to start the buying track with the course and Get The House.</p><Link href="/app/course" className="btn-gold">See the buying course</Link></div>
      )}
      <p className="text-sm text-stone-500">Already own a home? Go to <Link href="/app/owner" className="text-gold font-semibold">Path 2: Homeowner to House Hacker</Link>.</p>
    </div>
  );
}
