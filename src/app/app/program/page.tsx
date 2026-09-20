import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasProgram } from "@/lib/entitlements";
import { PRODUCTS } from "@/lib/products";
import { PROGRAM_DISCLAIMER, PROGRAM_PHASES } from "@/lib/program";

export default async function ProgramPage() {
  const user = await requireUser();
  if (!(await hasProgram(user.id))) redirect("/app/buy/program");
  const community = process.env.COMMUNITY_URL;
  const coaching = process.env.COACHING_URL;

  return (
    <div className="space-y-10">
      <div>
        <p className="label text-gold mb-2">Program member</p>
        <h1 className="font-serif text-4xl font-bold mb-2">The House Hacker Program</h1>
        <p className="text-stone-500">Your 12-month roadmap. Buy your home in about 6 months, run your business by the end of the year.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {[
          ["Join the community", "Meet the others in the Program, ask questions and share wins.", community, "Open the community"],
          ["Get guidance from Natalie", "Book time for help at your current milestone.", coaching, "Book a session"],
        ].map(([title, body, href, cta]) => (
          <div key={title as string} className="card p-8">
            <h2 className="font-serif text-2xl font-bold mb-2">{title}</h2>
            <p className="text-sm text-stone-500 mb-5">{body}</p>
            {href ? <a href={href as string} target="_blank" rel="noopener noreferrer" className="btn-gold">{cta}</a> : <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2">Link coming soon. It will appear here once Natalie adds it.</p>}
          </div>
        ))}
      </div>

      <ol className="space-y-4">
        {PROGRAM_PHASES.map((p, i) => (
          <li key={p.title} className="card p-8 flex gap-6 items-start">
            <span className="font-serif text-4xl font-bold text-gold w-10 shrink-0">{i + 1}</span>
            <div className="flex-1">
              <p className="label mb-1">{p.months}</p>
              <h3 className="font-serif text-2xl font-bold mb-2">{p.title}</h3>
              <p className="text-stone-600 leading-relaxed mb-4">{p.detail}</p>
              <div className="flex gap-2 flex-wrap">
                {p.tools.map(t => <Link key={t} href={PRODUCTS[t].path} className="btn-ghost !border !border-stone-200 !py-1.5 text-xs">{PRODUCTS[t].name} →</Link>)}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-xs text-stone-400 max-w-3xl leading-relaxed">{PROGRAM_DISCLAIMER}</p>
    </div>
  );
}
