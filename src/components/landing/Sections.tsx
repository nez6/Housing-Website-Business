import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PATHS } from "@/lib/paths";
import { PRODUCTS, PRODUCT_KEYS, priceLabel } from "@/lib/products";
import { ACCENT, JOURNEY, offerHref, productHref } from "@/lib/landing";
import { OFFERS, FOUNDERS_SEATS, monthlyAllFive, monthsToBreakEven, offerPrice } from "@/lib/offers";
import { PROGRAM_DISCLAIMER, PROGRAM_INCLUDES, PROGRAM_PHASES } from "@/lib/program";
import { ProductMock } from "./Mocks";

const NAV_LABEL: Record<string, string> = { budget: "Budget", markets: "Markets", house: "The House", business: "Business", home: "Home" };

export function Nav({ loggedIn }: { loggedIn: boolean }) {
  const order = JOURNEY.map(j => j.key);
  return (
    <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur border-b border-stone-200/70">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <Link href="/" className="font-serif text-base sm:text-lg font-bold whitespace-nowrap">The Future House Hackers</Link>
        <nav className="hidden lg:flex items-center gap-1">
          {order.map(k => <a key={k} href={`/#${k}`} className="btn-ghost">{NAV_LABEL[k]}</a>)}
          <Link href="/free-test" className="btn-ghost">Free value test</Link>
          <a href="/#paths" className="btn-ghost">Two paths</a>
          <Link href="/planner" className="btn-ghost">Free planner</Link>
          <a href="/#pricing" className="btn-ghost">Pricing</a>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {loggedIn ? <Link href="/app" className="btn">Dashboard</Link> : (<><Link href="/login" className="btn-ghost hidden sm:inline-flex">Log in</Link><Link href="/signup" className="btn !px-4 sm:!px-6">Get started</Link></>)}
        </div>
      </div>
    </header>
  );
}

function HeroJourney({ loggedIn }: { loggedIn: boolean }) {
  return (
    <div className="relative">
      <div className="absolute -inset-4 rounded-[2.5rem] bg-amber-200 opacity-50 blur-2xl" aria-hidden />
      <div className="relative bg-white rounded-3xl border border-stone-200 shadow-xl shadow-stone-200/60 p-8">
        <p className="label mb-6">Your path to the keys</p>
        <ol className="space-y-2">
          {JOURNEY.map(j => (
            <li key={j.key}>
              <Link href={productHref(j.key, loggedIn)} className="flex items-center gap-4 rounded-2xl px-3 py-3 hover:bg-stone-50 transition-colors group">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center font-serif font-bold ${ACCENT[j.key].chip}`}>{j.step}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{j.kicker}</span>
                  <span className="block text-xs text-stone-400">{PRODUCTS[j.key].name}</span>
                </span>
                <span className="text-stone-300 group-hover:text-ink transition-colors">→</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// Two paths, one product: rent to own, and own to house hack.
export function Paths({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section id="paths" className="scroll-mt-16 bg-white border-y border-stone-200">
      <div className="max-w-6xl mx-auto px-6 py-24">
        <p className="label text-gold mb-3 text-center">Two paths</p>
        <h2 className="font-serif text-4xl md:text-5xl font-bold text-center mb-4">Where are you starting?</h2>
        <p className="text-center text-stone-500 mb-14 max-w-2xl mx-auto">Whether you rent today or already own, there&apos;s a clear path with the tools and steps in the right order.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {Object.values(PATHS).map((p, i) => (
            <div key={p.key} className="card p-8 flex flex-col">
              <p className="label text-gold mb-2">Path {i + 1}</p>
              <h3 className="font-serif text-3xl font-bold mb-2">{p.label}</h3>
              <p className="font-semibold mb-1">{p.who}</p>
              <p className="text-sm text-stone-500 mb-6">{p.goal}</p>
              <ol className="space-y-3 flex-1 mb-8">
                {p.steps.map((s, n) => (
                  <li key={s.key} className="flex gap-3 text-sm"><span className="font-serif font-bold text-gold w-5 shrink-0">{n + 1}</span><span><span className="font-semibold">{s.title}.</span> <span className="text-stone-500">{s.body}</span></span></li>
                ))}
              </ol>
              <Link href={loggedIn ? p.hub : `/signup?next=${p.hub}`} className="btn w-full">{i === 0 ? "Start renting to owning" : "Start house hacking"}</Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Hero({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section className="relative overflow-hidden bg-[radial-gradient(70%_60%_at_80%_0%,#f4e9d2_0%,transparent_70%)]">
      <div className="max-w-6xl mx-auto px-6 pt-20 pb-28 grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <p className="label text-gold mb-6">For people who lead</p>
          <h1 className="font-serif text-5xl md:text-6xl xl:text-7xl font-bold leading-[1.03] mb-7">Buy your home on your own terms.</h1>
          <p className="text-lg text-stone-500 max-w-xl mb-10 leading-relaxed">
            One clear path from your first dollar saved to your closing day, and the tools to make the home pay for itself once you&apos;re in.
          </p>
          <div className="flex gap-3 flex-wrap">
            <Link href={productHref("house", loggedIn)} className="btn-gold">Start your pipeline</Link>
            <a href="#budget" className="btn-ghost !border !border-stone-300">See the five steps ↓</a>
          </div>
          <ol className="mt-12 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-stone-400 lg:hidden">
            {JOURNEY.map(j => <li key={j.key}><a href={`#${j.key}`} className="hover:text-ink"><span className="text-gold">{j.step}</span> {j.kicker}</a></li>)}
          </ol>
        </div>
        <div className="hidden lg:block"><HeroJourney loggedIn={loggedIn} /></div>
      </div>
    </section>
  );
}

export function ProductSections({ loggedIn }: { loggedIn: boolean }) {
  return (
    <div id="tools">
      {JOURNEY.map((j, i) => {
        const a = ACCENT[j.key];
        const flip = i % 2 === 1;
        return (
          <section key={j.key} id={j.key} className={`scroll-mt-16 ${flip ? "bg-white border-y border-stone-200" : ""}`}>
            <div className="max-w-6xl mx-auto px-6 py-28 grid lg:grid-cols-2 gap-16 items-center">
              <div className={flip ? "lg:order-2" : ""}>
                <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest ${a.chip}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${a.dot}`} />Step {j.step} · {j.kicker}
                </span>
                <h2 className="font-serif text-4xl md:text-5xl font-bold leading-[1.08] mt-6 mb-5">{j.headline}</h2>
                <p className="text-lg text-stone-500 leading-relaxed mb-8 max-w-lg">{j.body}</p>
                <ul className="space-y-3 mb-10">
                  {j.bullets.map(b => (
                    <li key={b} className="flex gap-3 items-start text-stone-700"><span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${a.dot}`} />{b}</li>
                  ))}
                </ul>
                <div className="flex items-center gap-5 flex-wrap">
                  <Link href={productHref(j.key, loggedIn)} className="btn">Open {PRODUCTS[j.key].name} →</Link>
                  <p className="text-sm text-stone-500"><span className="font-serif text-2xl font-bold text-ink">{priceLabel(j.key)}</span> / month · cancel anytime</p>
                </div>
              </div>
              <div className={flip ? "lg:order-1" : ""}><ProductMock product={j.key} /></div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function FinalCta({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section className="bg-panel text-white">
      <div className="max-w-6xl mx-auto px-6 py-24">
        <p className="label !text-amber-300 mb-3 text-center">Five tools. One path.</p>
        <h2 className="font-serif text-4xl md:text-5xl font-bold text-center mb-4">Start wherever you are.</h2>
        <p className="text-center text-stone-400 mb-14">Pick one tool or all five. Each is its own monthly plan, and you can cancel anytime.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {JOURNEY.map(j => (
            <Link key={j.key} href={productHref(j.key, loggedIn)} className="rounded-3xl bg-white/5 hover:bg-white/10 border border-white/10 p-6 transition-colors flex flex-col">
              <span className="font-serif text-3xl font-bold text-amber-300">{j.step}</span>
              <span className="font-semibold mt-3">{PRODUCTS[j.key].name}</span>
              <span className="text-xs text-stone-400 mt-1 flex-1">{j.kicker}</span>
              <span className="mt-4"><span className="font-serif text-2xl font-bold">{priceLabel(j.key)}</span><span className="text-xs text-stone-400"> / month</span></span>
              <span className="text-xs font-semibold mt-2 text-amber-300">Open →</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-paper">
      <div className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8">
        <div><p className="font-serif text-lg font-bold mb-2">The Future House Hackers</p><p className="text-xs text-stone-400 max-w-xs">Buy your home on your own terms.</p></div>
        <div className="flex flex-col gap-2 text-sm text-stone-500">
          {PRODUCT_KEYS.map(k => <a key={k} href={`/#${k}`} className="hover:text-ink">{PRODUCTS[k].name}</a>)}
          <span className="flex gap-4 text-xs text-stone-400 mt-2"><Link href="/terms" className="hover:text-ink">Terms</Link><Link href="/refunds" className="hover:text-ink">Refunds</Link><Link href="/privacy" className="hover:text-ink">Privacy</Link></span>
        </div>
        <p className="text-[11px] text-stone-400 leading-relaxed">
          Educational tools only. Not legal, financial, tax or real estate brokerage advice. Work with a licensed attorney, lender, title company and tax professional for your purchase.
        </p>
      </div>
    </footer>
  );
}

export function Offers({ loggedIn, seatsLeft }: { loggedIn: boolean; seatsLeft: number | null }) {
  const cheapest = Math.min(...JOURNEY.map(j => PRODUCTS[j.key].price));
  return (
    <section id="pricing" className="scroll-mt-16 bg-white border-y border-stone-200">
      <div className="max-w-6xl mx-auto px-6 py-28">
        <p className="label text-gold mb-3 text-center">Pricing</p>
        <h2 className="font-serif text-4xl md:text-5xl font-bold text-center mb-4">Choose how you want to start.</h2>
        <p className="text-center text-stone-500 mb-14 max-w-2xl mx-auto">Pick a single tool, get everything with one payment, or have us walk beside you the whole way.</p>
        <div className="grid lg:grid-cols-3 gap-6 items-stretch">
          <div className="card p-8 flex flex-col">
            <p className="label mb-3">One tool at a time</p>
            <p className="font-serif text-5xl font-bold">${cheapest}<span className="text-lg font-sans font-normal text-stone-400">+ / month</span></p>
            <p className="text-sm text-stone-500 mt-3 mb-6">Start with the tool you need most and add others later. Cancel anytime.</p>
            <ul className="space-y-2 text-sm text-stone-600 flex-1 mb-8">
              {JOURNEY.map(j => <li key={j.key} className="flex justify-between"><span>{PRODUCTS[j.key].name}</span><span className="font-semibold">${PRODUCTS[j.key].price}</span></li>)}
            </ul>
            <a href="#budget" className="btn-ghost !border !border-stone-300 w-full">Choose a tool</a>
          </div>

          <div className="card p-8 flex flex-col border-2 !border-ink">
            <p className="label mb-3">Founders Deal · {seatsLeft == null ? `Only ${FOUNDERS_SEATS} seats` : seatsLeft > 0 ? `${seatsLeft} of ${FOUNDERS_SEATS} seats left` : "Sold out"}</p>
            <p className="font-serif text-5xl font-bold">{offerPrice("lifetime")}<span className="text-lg font-sans font-normal text-stone-400"> one time</span></p>
            <p className="text-sm text-stone-500 mt-3 mb-6">{OFFERS.lifetime.tagline}</p>
            <ul className="space-y-3 text-sm text-stone-700 flex-1 mb-8">
              {["All five tools, no monthly fees, lifetime access", "The course: buy in 6 months, get renters in 6 months", "10 one-on-one calls, 15 minutes each, from buying to setting up your house hack", "Help getting your first renter", "Lifetime access to any and all group calls"].map(i => <li key={i} className="flex gap-3"><span className="text-gold">✓</span>{i}</li>)}
              <li className="text-xs text-stone-400 pt-2">Separately, the five tools cost ${monthlyAllFive} a month, so this pays for itself in about {monthsToBreakEven} months.</li>
            </ul>
            {seatsLeft == null || seatsLeft > 0 ? <Link href={offerHref("lifetime", loggedIn)} className="btn w-full">Claim a founders seat</Link> : <span className="btn-ghost !border !border-stone-300 w-full justify-center opacity-60">Sold out</span>}
          </div>

          <div className="card p-8 flex flex-col !bg-panel text-white !border-0 relative">
            <span className="absolute -top-3 left-8 bg-gold text-white text-[10px] font-bold uppercase tracking-widest rounded-full px-3 py-1">Most support</span>
            <p className="label !text-amber-300 mb-3">The House Hacker Program</p>
            <p className="font-serif text-5xl font-bold">{offerPrice("program")}<span className="text-lg font-sans font-normal text-stone-400"> one time</span></p>
            <p className="text-sm text-stone-300 mt-3 mb-6">{OFFERS.program.tagline}</p>
            <ul className="space-y-3 text-sm text-stone-200 flex-1 mb-8">
              {["Everything in the $2,000 plan", "A private community", "Hand-holding at every milestone", "A 12-month roadmap"].map(i => <li key={i} className="flex gap-3"><span className="text-amber-300">✓</span>{i}</li>)}
            </ul>
            <Link href={offerHref("program", loggedIn)} className="btn-gold w-full">Join the Program</Link>
            <a href="#program" className="text-center text-xs text-stone-400 mt-4 hover:text-white">See how it works ↓</a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProgramSection({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section id="program" className="scroll-mt-16">
      <div className="max-w-6xl mx-auto px-6 py-28">
        <div className="grid lg:grid-cols-5 gap-16">
          <div className="lg:col-span-2">
            <p className="label text-gold mb-3">The House Hacker Program</p>
            <h2 className="font-serif text-4xl md:text-5xl font-bold leading-[1.08] mb-6">You don&apos;t have to do it alone.</h2>
            <p className="text-lg text-stone-500 leading-relaxed mb-8">
              A community and a guide for the whole journey. The goal: buy your home in about six months, and have your business running by the end of the year.
            </p>
            <ul className="space-y-5 mb-10">
              {PROGRAM_INCLUDES.map(([t, d]) => (
                <li key={t} className="flex gap-4"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gold shrink-0" /><div><p className="font-semibold">{t}</p><p className="text-sm text-stone-500">{d}</p></div></li>
              ))}
            </ul>
            <Link href={offerHref("program", loggedIn)} className="btn-gold">Join the Program · {offerPrice("program")}</Link>
          </div>
          <ol className="lg:col-span-3 relative space-y-4 before:absolute before:left-[1.35rem] before:top-4 before:bottom-4 before:w-px before:bg-stone-200">
            {PROGRAM_PHASES.map((p, i) => (
              <li key={p.title} className="relative flex gap-5">
                <span className="relative z-10 w-11 h-11 shrink-0 rounded-full bg-white border-2 border-gold text-gold font-serif font-bold flex items-center justify-center">{i + 1}</span>
                <div className="card p-6 flex-1">
                  <p className="label mb-1">{p.months}</p>
                  <h3 className="font-serif text-xl font-bold mb-1">{p.title}</h3>
                  <p className="text-sm text-stone-500 leading-relaxed mb-3">{p.detail}</p>
                  <div className="flex gap-2 flex-wrap">
                    {p.tools.map(t => <a key={t} href={`#${t}`} className={`rounded-full px-3 py-1 text-[11px] font-semibold ${ACCENT[t].chip}`}>{PRODUCTS[t].name}</a>)}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <p className="text-[11px] text-stone-400 mt-12 max-w-3xl leading-relaxed">{PROGRAM_DISCLAIMER}</p>
      </div>
    </section>
  );
}
