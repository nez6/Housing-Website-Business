import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasCourse, hasRenter } from "@/lib/entitlements";
import { PLAYBOOK, PLAYBOOK_DISCLAIMER, PLAYBOOK_INTRO } from "@/lib/playbook";
import { PRODUCTS } from "@/lib/products";

export default async function PlaybookPage() {
  const user = await requireUser();
  if (!(await hasCourse(user.id)) && !(await hasRenter(user.id))) redirect("/app/renter");

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <Link href="/app/course" className="text-xs text-stone-400 hover:text-ink">← Course</Link>
        <p className="label text-gold mt-3 mb-2">Renter Playbook</p>
        <h1 className="font-serif text-4xl font-bold mb-3">House hack your rental. Save your down payment.</h1>
        <p className="text-lg text-stone-600 leading-relaxed">{PLAYBOOK_INTRO}</p>
      </div>
      {PLAYBOOK.map(step => (
        <section key={step.title} className="card p-8">
          <h2 className="font-serif text-2xl font-bold mb-2">{step.title}</h2>
          <p className="text-stone-600 mb-4">{step.intro}</p>
          <ul className="space-y-2 text-sm text-stone-700 leading-relaxed">
            {step.points.map(p => <li key={p} className="flex gap-3"><span className="text-gold">✓</span><span>{p}</span></li>)}
          </ul>
          {step.watchOut && <p className="text-xs bg-amber-50 text-amber-900 rounded-xl px-4 py-3 mt-4"><strong>Watch out:</strong> {step.watchOut}</p>}
          <div className="flex gap-2 flex-wrap mt-5">
            {step.cta && <Link href={step.cta.href} className="btn-gold">{step.cta.label} →</Link>}
            {step.tools?.map(t => <Link key={t} href={PRODUCTS[t].path} className="btn-ghost !border !border-stone-200 !py-1.5 text-xs">{PRODUCTS[t].name} →</Link>)}
          </div>
        </section>
      ))}
      <p className="text-xs text-stone-400 leading-relaxed">{PLAYBOOK_DISCLAIMER}</p>
    </div>
  );
}
