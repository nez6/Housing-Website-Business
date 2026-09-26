import Link from "next/link";
import { notFound } from "next/navigation";
import { CASE_STUDIES, RESULTS_DISCLAIMER, visible } from "@/lib/social-proof";
import { PRODUCTS } from "@/lib/products";

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = visible(CASE_STUDIES).find(x => x.slug === slug);
  if (!c) notFound();

  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <Link href="/" className="text-xs text-stone-400 hover:text-ink">← The Future House Hackers</Link>
      {(c.sample || c.draft) && <p className="mt-6 text-xs font-bold uppercase tracking-widest bg-amber-100 text-amber-800 rounded-xl px-4 py-2">{c.draft ? "Draft. Story in progress. Hidden in production." : "Sample template. Replace with a real customer story. Hidden in production."}</p>}
      {c.kind === "illustrative" && (
        <div className="mt-6 text-center">
          <p className="font-serif text-3xl font-bold text-gold mb-2">This could be you!</p>
          <p className="text-sm bg-stone-100 text-stone-600 rounded-xl px-4 py-3 leading-relaxed">
            This is an illustrative example, not a real customer. The figures are worked examples using today&apos;s mortgage rate and the same formulas as our Budget Planner and Down payment planner, so you can enter them yourself and see the same result.
          </p>
        </div>
      )}
      <p className="label text-gold mt-8 mb-3">{[c.who, c.where].filter(Boolean).join(" · ")}</p>
      <h1 className="font-serif text-5xl font-bold leading-tight mb-10">{c.headline}</h1>
      {c.image && (
        <figure className="mb-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.image.src} alt={c.image.alt} className="w-full h-auto rounded-3xl" />
          {c.image.caption && <figcaption className="text-xs text-stone-400 mt-2">{c.image.caption}</figcaption>}
        </figure>
      )}

      <div className="grid grid-cols-3 gap-4 mb-14">
        {c.results.map(r => (
          <div key={r.label} className="card p-5 text-center">
            <p className="font-serif text-2xl font-bold">{r.value}</p>
            <p className="text-[11px] text-stone-400 mt-1">{r.label}</p>
          </div>
        ))}
      </div>

      <article className="space-y-12">
        <section><p className="label mb-3">Where they started</p><p className="text-lg leading-relaxed">{c.before}</p></section>
        <section><p className="label mb-3">What was in the way</p><p className="text-lg leading-relaxed">{c.obstacle}</p></section>
        <section>
          <p className="label mb-3">What they did</p>
          <ol className="space-y-4">
            {c.approach.map((step, i) => (
              <li key={i} className="flex gap-4">
                <span className="font-serif text-2xl font-bold text-gold w-8 shrink-0">{i + 1}</span>
                <div>
                  <p className="font-serif text-xl font-bold mb-1">{step.title}</p>
                  <p className="text-lg leading-relaxed text-stone-700">{step.detail}</p>
                  {step.track && (
                    <Link href="/signup" className="mt-3 inline-block rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm hover:bg-amber-100 transition-colors">
                      <span className="label text-gold block mb-0.5">Your track: {PRODUCTS[step.track.product].name}</span>
                      <span className="text-stone-700">{step.track.action}</span>
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
        {c.quote && (
          <blockquote className="border-l-4 border-gold pl-6 font-serif text-2xl leading-relaxed">
            &ldquo;{c.quote.text}&rdquo;<footer className="text-sm font-sans text-stone-400 mt-3">{c.quote.name}</footer>
          </blockquote>
        )}
      </article>

      <section className="card p-10 mt-16 text-center">
        <h2 className="font-serif text-3xl font-bold mb-3">Your version of this story starts with one step.</h2>
        <p className="text-stone-500 mb-6">Get the same pipeline, with every stage, dependency and deadline laid out.</p>
        <Link href="/signup" className="btn-gold">Start your pipeline</Link>
      </section>
      <p className="text-[11px] text-stone-400 mt-8">{RESULTS_DISCLAIMER}</p>
    </main>
  );
}
