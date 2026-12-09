import Link from "next/link";
import { db } from "@/lib/db";
import { requireProduct } from "@/lib/entitlements";
import { defaultCriteria, isStale, rank, regularApy, yearlyInterest, type Criteria } from "@/lib/savings";
import { markOpened } from "./actions";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

type Params = { amount?: string; insured?: string; noFee?: string; fitsBalance?: string; set?: string; opened?: string };

export default async function SavingsFinderPage({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireProduct("budget");
  const sp = await searchParams;
  const [profile, accounts] = await Promise.all([
    db.budgetProfile.findUnique({ where: { userId: user.id } }),
    db.savingsAccountOption.findMany({ where: { active: true } }),
  ]);

  // The search runs on its own using the savings amount from their plan. Changing the form re-runs it (set=1).
  const base = defaultCriteria(profile?.currentSavings ?? 0);
  const amt = parseFloat(sp.amount ?? "");
  const c: Criteria = sp.set
    ? { amount: Number.isFinite(amt) && amt >= 0 ? amt : base.amount, insured: sp.insured === "on", noFee: sp.noFee === "on", fitsBalance: sp.fitsBalance === "on" }
    : base;
  const { matches, misses } = rank(accounts, c);
  const best = matches[0];
  const monthlySave = profile ? profile.monthlyIncome * (profile.savePct / 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Link href="/app/budget" className="text-xs text-stone-400 hover:text-ink">← Budget Planner</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-2">Find a high-yield savings account</h1>
        <p className="text-stone-500 max-w-2xl">Your savings should be earning interest. We search the accounts we track using the criteria below and rank the ones that fit you.</p>
      </div>

      {sp.opened && <p className="card p-4 text-sm bg-emerald-50 border-emerald-200 text-emerald-800">Nice work. We&apos;ve ticked &ldquo;high-yield savings account&rdquo; in your plan. Next step is below: make saving automatic.</p>}
      {profile?.hasHysa && !sp.opened && <p className="card p-4 text-sm">You have a high-yield account{profile.hysaBank ? ` at ${profile.hysaBank}` : ""}. You can still compare rates here at any time.</p>}

      {/* What the difference is worth, in their own dollars */}
      {c.amount > 0 && (
        <section className="card p-6 md:p-8">
          <p className="label text-gold mb-1">What your {money(c.amount)} could earn in a year</p>
          <div className="grid sm:grid-cols-2 gap-6 mt-3">
            <div><p className="text-sm text-stone-500">Regular savings (about {regularApy}%)</p><p className="font-serif text-3xl font-bold">{money(yearlyInterest(c.amount, regularApy))}</p></div>
            <div><p className="text-sm text-stone-500">{best ? `${best.bank} (${best.apy.toFixed(2)}%)` : "High-yield savings (about 4%)"}</p><p className="font-serif text-3xl font-bold text-emerald-600">{money(yearlyInterest(c.amount, best?.apy ?? 4))}</p></div>
          </div>
          <p className="text-xs text-stone-400 mt-4">Before taxes, assuming the rate stays the same for a year. Rates on savings accounts can change at any time. Interest is taxable income, and your bank sends a 1099-INT if you earn $10 or more.</p>
        </section>
      )}

      <details className="card p-6 md:p-8" open={!profile?.hasHysa}>
        <summary className="font-serif text-xl font-bold cursor-pointer">New to high-yield savings? Read this first (1 minute)</summary>
        <div className="mt-4 space-y-3 text-sm text-stone-600 leading-relaxed">
          <p><b>It&apos;s a normal savings account that pays more interest.</b> Online banks have lower costs than banks with branches, so they can pay you more on the same money.</p>
          <p><b>Your money is protected the same way.</b> At an FDIC-insured bank (or an NCUA-insured credit union), deposits are insured up to $250,000 per person, per bank, per account type. You can check any bank on the FDIC&apos;s <a href="https://banks.data.fdic.gov/bankfind-suite/bankfind" target="_blank" rel="noopener noreferrer" className="underline">BankFind</a> or the NCUA&apos;s <a href="https://mapping.ncua.gov/" target="_blank" rel="noopener noreferrer" className="underline">credit union locator</a>.</p>
          <p><b>You can still get to it.</b> Transfers to your checking account usually take 1–3 business days, so keep a little in checking for everyday spending. Some banks limit savings withdrawals to around six a month.</p>
          <p><b>What to look for:</b> insured, no monthly fee, no minimum you can&apos;t meet, and a rate that applies to your whole balance. Those are the boxes below.</p>
        </div>
      </details>

      <form className="card p-6 md:p-8 space-y-4">
        <input type="hidden" name="set" value="1" />
        <h2 className="font-serif text-xl font-bold">Your search</h2>
        <label className="block max-w-xs"><span className="label block mb-1">How much would you put in? ($)</span><input name="amount" type="number" min={0} step="any" defaultValue={c.amount || ""} className="field" />{!sp.set && profile && <span className="text-[11px] text-stone-400">From your plan. Change it to try a different amount.</span>}</label>
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" name="insured" defaultChecked={c.insured} className="accent-[#b8893a]" /> FDIC or NCUA insured</label>
          <label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" name="noFee" defaultChecked={c.noFee} className="accent-[#b8893a]" /> No monthly fee</label>
          <label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" name="fitsBalance" defaultChecked={c.fitsBalance} className="accent-[#b8893a]" /> I can meet the minimum to open and to earn the full rate</label>
        </div>
        <button className="btn">Search again</button>
      </form>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-bold">{matches.length ? matches.length === 1 ? "1 account matches" : `${matches.length} accounts match` : "Matches"}</h2>
        {accounts.length === 0 && <p className="card p-6 text-sm text-stone-500">We&apos;re updating our list of accounts. Check back soon, or use the checklist above to compare any bank yourself.</p>}
        {accounts.length > 0 && matches.length === 0 && <p className="card p-6 text-sm text-stone-500">Nothing matches every box. Try unticking one, or look at the accounts below and why each was left out.</p>}
        {matches.map((a, i) => (
          <div key={a.id} className={`card p-5 grid md:grid-cols-[1fr_auto] gap-4 items-center ${i === 0 ? "border-gold/60" : ""}`}>
            <div>
              <p className="font-semibold">{i === 0 && <span className="label text-gold mr-2">Best match</span>}{a.bank}{a.account && <span className="font-normal text-stone-500"> · {a.account}</span>}</p>
              <p className="text-sm text-stone-600 mt-1"><b className="text-emerald-600">{a.apy.toFixed(2)}% APY</b>{c.amount > 0 && <> · about <b>{money(yearlyInterest(c.amount, a.apy))}</b> a year on {money(c.amount)}</>}</p>
              <p className="text-xs text-stone-400 mt-1">{a.minDeposit ? `$${a.minDeposit.toLocaleString()} to open` : "No minimum to open"} · {a.monthlyFee ? `$${a.monthlyFee}/month fee` : "No monthly fee"} · {a.insured === "none" ? "Not insured" : `${a.insured} insured`} · Rate checked {a.checkedOn}{isStale(a.checkedOn) && <span className="text-amber-700"> (may have changed)</span>}</p>
              {a.notes && <p className="text-xs text-stone-500 mt-1">{a.notes}</p>}
            </div>
            <div className="flex gap-2 flex-wrap">
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="btn-gold">See it at {a.bank} ↗</a>
              <form action={markOpened}><input type="hidden" name="id" value={a.id} /><button className="btn-ghost !border !border-stone-200">I opened this</button></form>
            </div>
          </div>
        ))}
        {misses.length > 0 && (
          <details className="card p-5 text-sm">
            <summary className="cursor-pointer text-stone-500">{misses.length} left out, and why</summary>
            <ul className="mt-3 space-y-1">{misses.map(({ a, why }) => <li key={a.id}><b>{a.bank}</b> ({a.apy.toFixed(2)}%): <span className="text-stone-500">{why}</span></li>)}</ul>
          </details>
        )}
        {!profile?.hasHysa && (
          <form action={markOpened} className="flex gap-2 items-center flex-wrap text-sm text-stone-500">
            Opened one somewhere else? <input name="bank" placeholder="Bank name" maxLength={100} className="field !w-48 !py-2" /><button className="btn-ghost !border !border-stone-200">Mark as opened</button>
          </form>
        )}
      </section>

      <section className="card p-6 md:p-8">
        <p className="label text-gold mb-1">After you open it</p>
        <h2 className="font-serif text-2xl font-bold mb-3">Make saving automatic</h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-stone-600">
          <li>Link the new account to your checking account (the bank walks you through it).</li>
          <li>Move your savings over. Keep about one month of spending in checking.</li>
          <li>Set up an automatic transfer for the day after payday{monthlySave > 0 ? <>: your plan says <b>{money(monthlySave)}</b> a month ({profile!.savePct}% of take-home)</> : null}. With two jobs, set one transfer per job, or a weekly transfer.</li>
          <li>Each time you get paid, log it in the <Link href="/app/budget" className="underline">&ldquo;Got paid?&rdquo; box</Link> so your budget stays current.</li>
        </ol>
      </section>

      <p className="text-xs text-stone-400">Education only, not financial advice. Confirm the rate, fees and terms on the bank&apos;s site before opening.</p>
    </div>
  );
}
