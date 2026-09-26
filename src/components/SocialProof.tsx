import Link from "next/link";
import { CASE_STUDIES, RESULTS_DISCLAIMER, TESTIMONIALS, visible } from "@/lib/social-proof";
import { PRODUCTS } from "@/lib/products";
import { ACCENT, productHref } from "@/lib/landing";

const SampleBadge = ({ draft }: { draft?: boolean }) => (
  <span className="inline-block text-[10px] font-bold uppercase tracking-widest bg-amber-100 text-amber-800 rounded-full px-3 py-1 mb-3">
    {draft ? "Draft. Story in progress. Hidden in production." : "Sample. Replace with a real customer. Hidden in production."}
  </span>
);

export function Testimonials({ loggedIn = false }: { loggedIn?: boolean }) {
  const items = visible(TESTIMONIALS);
  if (items.length === 0) return null;
  return (
    <section className="max-w-6xl mx-auto px-6 pb-24">
      <p className="label text-gold mb-3 text-center">In their words</p>
      <h2 className="font-serif text-4xl font-bold text-center mb-12">People like you, who did it their way.</h2>
      <div className={items.length < 3 ? "flex flex-wrap justify-center gap-6" : "grid md:grid-cols-3 gap-6"}>
        {items.map((t, i) => (
          <figure key={i} className={`card p-8 flex flex-col ${items.length < 3 ? "max-w-lg" : ""}`}>
            {t.sample && <SampleBadge />}
            <blockquote className="font-serif text-lg leading-relaxed flex-1">&ldquo;{t.quote}&rdquo;</blockquote>
            {t.outcome && <p className="mt-5 text-sm font-semibold text-gold">{t.outcome}</p>}
            <figcaption className="mt-4 text-sm"><span className="font-semibold">{t.name}</span><span className="text-stone-400"> · {t.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <div className="text-center mt-10"><Link href={productHref("house", loggedIn)} className="btn">Start your own pipeline →</Link></div>
      <p className="text-[11px] text-stone-400 text-center mt-6 max-w-2xl mx-auto">{RESULTS_DISCLAIMER}</p>
    </section>
  );
}

export function CaseStudies() {
  const items = visible(CASE_STUDIES);
  if (items.length === 0) return null;
  return (
    <section className="bg-white border-y border-stone-200">
      <div className="max-w-6xl mx-auto px-6 py-24">
        <p className="label text-gold mb-3 text-center">Case studies</p>
        <h2 className="font-serif text-4xl font-bold text-center mb-12">See exactly how it can be done.</h2>
        <div className={items.length === 1 ? "max-w-xl mx-auto" : "grid md:grid-cols-2 gap-6 max-w-4xl mx-auto"}>
          {items.map(c => (
            <div key={c.slug} className="card p-8 flex flex-col hover:shadow-md transition-shadow">
              {(c.sample || c.draft) && <SampleBadge draft={c.draft} />}
              {c.kind === "illustrative" && <p className="text-center text-2xl font-serif font-bold text-gold mb-4">This could be you!</p>}
              {c.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image.src} alt={c.image.alt} className="w-full h-auto rounded-2xl mb-4" />
              )}
              <p className="label mb-2">{[c.who, c.where].filter(Boolean).join(" · ")}</p>
              <h3 className="font-serif text-2xl font-bold mb-3">{c.headline}</h3>
              <div className="flex gap-6 flex-wrap mb-4">
                {c.results.slice(0, 3).map(r => (
                  <div key={r.label}><p className="font-serif text-xl font-bold">{r.value}</p><p className="text-[11px] text-stone-400">{r.label}</p></div>
                ))}
              </div>
              {Array.from(new Set(c.approach.flatMap(a => (a.track ? [a.track.product] : [])))).length > 0 && (
                <div className="mb-5">
                  <p className="label mb-2">Tools used</p>
                  <div className="flex gap-2 flex-wrap">
                    {Array.from(new Set(c.approach.flatMap(a => (a.track ? [a.track.product] : [])))).map(k => (
                      <Link key={k} href={`/#${k}`} className={`rounded-full px-3 py-1 text-[11px] font-semibold ${ACCENT[k].chip}`}>{PRODUCTS[k].name}</Link>
                    ))}
                  </div>
                </div>
              )}
              <Link href={`/case-studies/${c.slug}`} className="mt-auto text-sm font-semibold text-gold">Read the full story →</Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
