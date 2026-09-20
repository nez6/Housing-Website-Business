import Link from "next/link";
import { productHref } from "@/lib/landing";

// Landing-page bio. Uses only confirmed facts, so it is safe to publish as is.
// Add more (LinkedIn background, your numbers) in FOUNDER when you're ready.
export function MeetNatalie({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <section id="meet-natalie" className="max-w-4xl mx-auto px-6 py-24">
      <p className="label text-gold mb-3 text-center">Natalie Zachariah</p>
      <h2 className="font-serif text-4xl md:text-5xl font-bold text-center leading-tight mb-10">Meet the founder</h2>
      <div className="card overflow-hidden grid md:grid-cols-5">
        <div className="md:col-span-2 order-last md:order-first">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/natalie.jpg"
            width={706}
            height={992}
            alt="Natalie Zachariah smiling in a cream blazer and trousers on a rooftop terrace at sunset, with a city skyline behind her"
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="md:col-span-3 p-8 md:p-10 space-y-4 text-sm leading-relaxed">
          <p>
            Hi, I&apos;m Natalie. I&apos;m not a guru. I&apos;m a single woman who bought a house on my own, and I&apos;m house hacking it now, living in it while it helps pay for itself. If I can figure it out, so can you.
          </p>
          <p>
            I love to teach because I love helping people. And I know that jumping into business, or into the biggest purchase of your life, can feel scary. So I built a Phase 1 plan: one simple first step, laid out in order, so you&apos;re never left guessing what comes next.
          </p>
          <p>
            Why real estate? Over time it has historically grown in value, it can diversify a portfolio that&apos;s mostly stocks or savings, and with so much changing right now, owning something real feels steadier to me. It isn&apos;t risk-free, and I&apos;ll never pretend it is. But it&apos;s one of the calmer places to begin.
          </p>
          <p className="font-serif text-xl">
            You can do this. You don&apos;t need a perfect plan, just a first step.
          </p>
          <div className="flex gap-3 flex-wrap pt-2">
            <Link href={productHref("house", loggedIn)} className="btn-gold">Start with Get The House</Link>
            <Link href="/case-studies/this-could-be-you" className="btn-ghost !border !border-stone-200">See how it can work</Link>
          </div>
          <p className="text-stone-500 text-xs">
            I&apos;m not a lawyer, lender or tax professional, and I&apos;ll always tell you when to bring one in. Real estate carries risk like any investment, so go in with a plan and the right people beside you.
          </p>
        </div>
      </div>
    </section>
  );
}
