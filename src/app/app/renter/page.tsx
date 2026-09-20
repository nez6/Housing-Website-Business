import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasRenter } from "@/lib/entitlements";
import { RENTER_PLAN } from "@/lib/products";
import { prerequisites, startingTrack } from "@/lib/readiness";
import { SubscribeButton } from "@/components/SubscribeButton";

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
          <p className="label text-gold mb-2">Renter to Homeowner</p>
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
        <p className="text-xs text-stone-400 leading-relaxed">Education and organization tools. Not legal, tax, financial or real estate advice. Lease, subletting and roommate rules vary by state and city.</p>
      </div>
    );
  }

  const [profile, visionCount, homes, subleases] = await Promise.all([
    db.budgetProfile.findUnique({ where: { userId: user.id } }),
    db.visionItem.count({ where: { userId: user.id } }),
    db.place.count({ where: { userId: user.id, price: { not: null } } }),
    db.sublease.findMany({ where: { userId: user.id, active: true } }),
  ]);
  const income = subleases.reduce((s, x) => s + x.rent, 0);
  const track = profile ? startingTrack(prerequisites(profile)) : null;
  const steps = [
    { n: "01", title: "Your plan", href: "/app/budget/plan", cta: profile ? "View plan" : "Set up your plan", status: profile ? `Saving ${profile.savePct}% of take-home for your home` : "Income, goals, home savings and prerequisites" },
    { n: "02", title: "Dream vision", href: "/app/renter/vision", cta: visionCount ? "Open vision" : "Start your vision", status: visionCount ? `${visionCount} goal${visionCount === 1 ? "" : "s"} across your life` : "Write the life you're building" },
    { n: "03", title: "Goal homes", href: "/app/renter/homes", cta: homes ? "Open goal homes" : "Add a goal home", status: homes ? `${homes} home${homes === 1 ? "" : "s"}, with costs and your ready date` : "The homes you want, and what each takes" },
    { n: "04", title: "Sublease manager", href: "/app/renter/subleases", cta: subleases.length ? "Manage rooms" : "Set up subleasing", status: subleases.length ? `${subleases.length} room${subleases.length === 1 ? "" : "s"} rented, $${Math.round(income).toLocaleString()} a month` : "Rent a room the right way and save faster" },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <p className="label text-gold mb-2">Renter to Homeowner</p>
        <h1 className="font-serif text-4xl font-bold mb-2">Your path from renting to owning</h1>
        <p className="text-stone-500">Four steps, in order. Use the tracker every month to see how close you are.</p>
      </div>
      <ol className="space-y-3">
        {steps.map(s => (
          <li key={s.n} className="card p-6 flex items-center gap-5 flex-wrap">
            <span className="font-serif text-3xl font-bold text-gold w-12 shrink-0">{s.n}</span>
            <div className="flex-1 min-w-56"><p className="font-serif text-xl font-bold">{s.title}</p><p className="text-sm text-stone-500">{s.status}</p></div>
            <Link href={s.href} className="btn">{s.cta}</Link>
          </li>
        ))}
      </ol>
      <div className="grid md:grid-cols-2 gap-4">
        <Link href="/app/budget" className="card p-6 hover:border-stone-300 transition-colors"><p className="font-semibold">Budget tracker</p><p className="text-sm text-stone-500">Log income, spending and savings each month.</p></Link>
        <Link href="/app/playbook" className="card p-6 hover:border-stone-300 transition-colors"><p className="font-semibold">Renter Playbook</p><p className="text-sm text-stone-500">The six steps to house hack your rental.</p></Link>
      </div>
      {track === "buy" && (
        <div className="card p-6 bg-amber-50 border-amber-200"><p className="font-semibold">You've met the prerequisites.</p><p className="text-sm text-stone-600 mb-3">You're ready to start the buying track with the course and Get The House.</p><Link href="/app/course" className="btn-gold">See the buying course</Link></div>
      )}
    </div>
  );
}
