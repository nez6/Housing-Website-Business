import Link from "next/link";
import { requireProduct } from "@/lib/entitlements";
import { getSeries, latest, since, spread, yoy } from "@/lib/fred";
import { STATES, loadStateDetail, loadStates, type Lens } from "@/lib/markets";
import { LineChartCard, ScoreBars } from "@/components/Charts";
import { DownPaymentPlanner } from "@/components/DownPaymentPlanner";

type Params = { tab?: string; lens?: string; minPop?: string; state?: string };

const TABS = [["macro", "Macroeconomics"], ["personal", "Personal finance"], ["housing", "Housing markets"]] as const;

export default async function MarketsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireProduct("markets");
  const p = await searchParams;
  const tab = TABS.some(t => t[0] === p.tab) ? p.tab! : "macro";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-bold mb-2">Market Analytics</h1>
        <p className="text-stone-500">Live data from the Federal Reserve (FRED): the economy, your finances and where to buy.</p>
      </div>
      <nav className="flex gap-2 flex-wrap">
        {TABS.map(([key, label]) => (
          <Link key={key} href={`/app/markets?tab=${key}`} className={tab === key ? "btn" : "btn-ghost !border !border-stone-200"}>{label}</Link>
        ))}
      </nav>
      {tab === "macro" && <Macro />}
      {tab === "personal" && <Personal />}
      {tab === "housing" && <Housing p={p} />}
      <p className="text-sm bg-stone-50 rounded-xl px-4 py-3">Have a specific address in mind? <Link href="/app/renter/homes" className="underline font-semibold">Add it as a goal home</Link> to see its insurance estimate, crime data, seasonal weather and a picture of life there.</p>
      <p className="text-xs text-stone-400">Source: Federal Reserve Bank of St. Louis, FRED. Data is cached for 24 hours. For education only, not investment advice.</p>
    </div>
  );
}

async function Macro() {
  const [mortgage, fed, cpi, unemp, t10] = await Promise.all(["MORTGAGE30US", "FEDFUNDS", "CPIAUCSL", "UNRATE", "DGS10"].map(getSeries));
  return (
    <div className="space-y-6">
      <p className="card p-5 text-sm text-stone-600 leading-relaxed">
        <span className="font-semibold text-ink">What moves your mortgage rate?</span> Mostly the 10-year Treasury yield, not the Fed&apos;s headline rate. Over 1990–2026, mortgage rates and the 10-year yield have moved almost in lockstep, and the Fed&apos;s rate follows less closely. A Fed rate cut does not automatically lower what you pay.
      </p>
      <div className="grid md:grid-cols-2 gap-6">
        <LineChartCard title="30-year mortgage rate" subtitle="Freddie Mac weekly average" data={since(mortgage, 5)} unit="%" />
        <LineChartCard title="10-year Treasury yield" subtitle="What mortgage rates follow most closely" data={since(t10, 5)} unit="%" color="#4f46e5" />
        <LineChartCard title="Mortgage rate minus 10-year yield" subtitle="The gap lenders add on top of Treasuries" data={since(spread(mortgage, t10), 5)} unit=" pts" color="#e11d48" />
        <LineChartCard title="Federal funds rate" subtitle="The rate the Fed sets, monthly" data={since(fed, 5)} unit="%" color="#7c3aed" />
        <LineChartCard title="Inflation" subtitle="CPI, change vs. a year earlier" data={since(yoy(cpi), 5)} unit="%" color="#d97706" />
        <LineChartCard title="Unemployment rate" subtitle="U.S., monthly" data={since(unemp, 5)} unit="%" color="#059669" />
      </div>
    </div>
  );
}

async function Personal() {
  const [saving, dsr, debt, mortgage] = await Promise.all(["PSAVERT", "TDSP", "HDTGPDUSQ163N", "MORTGAGE30US"].map(getSeries));
  const rate = Math.round((latest(mortgage)?.value ?? 7) * 100) / 100;
  return (
    <div className="space-y-6">
      <DownPaymentPlanner rate={rate} />
      <div className="grid md:grid-cols-3 gap-6">
        <LineChartCard title="Personal saving rate" subtitle="% of disposable income" data={since(saving, 10)} unit="%" color="#059669" />
        <LineChartCard title="Household debt service" subtitle="Debt payments as % of income" data={since(dsr, 10)} unit="%" color="#e11d48" />
        <LineChartCard title="Household debt" subtitle="% of GDP" data={since(debt, 15)} unit="%" decimals={1} color="#4f46e5" />
      </div>
    </div>
  );
}

async function Housing({ p }: { p: Params }) {
  const lens: Lens = p.lens === "buy" ? "buy" : "invest";
  const minPop = parseFloat(p.minPop ?? "0") || 0;
  const all = await loadStates(lens);
  const rows = all.filter(r => r.population >= minPop * 1_000_000);
  const top = rows.slice(0, 15);
  const selected = STATES.find(([c]) => c === p.state)?.[0] ?? top[0]?.code;
  const detail = selected ? await loadStateDetail(selected) : null;
  const name = STATES.find(([c]) => c === selected)?.[1];

  return (
    <div className="space-y-8">
      <form className="card p-6 flex items-end gap-4 flex-wrap" method="get">
        <input type="hidden" name="tab" value="housing" />
        <label className="block"><span className="label block mb-1">I want to</span>
          <select name="lens" defaultValue={lens} className="field"><option value="invest">Invest (appreciation)</option><option value="buy">Buy a home (affordability)</option></select></label>
        <label className="block"><span className="label block mb-1">Population</span>
          <select name="minPop" defaultValue={String(minPop)} className="field"><option value="0">Any size</option><option value="1">1M+</option><option value="5">5M+</option><option value="10">10M+</option></select></label>
        <label className="block"><span className="label block mb-1">Look closer at</span>
          <select name="state" defaultValue={selected} className="field">{STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
        <button className="btn">Update</button>
      </form>

      {rows.length === 0 ? (
        <p className="card p-8 text-sm text-stone-500">No market data loaded. Check your connection to FRED, or set FRED_API_KEY.</p>
      ) : (
        <div className="grid lg:grid-cols-5 gap-8">
          <section className="card p-8 lg:col-span-2">
            <h2 className="font-serif text-xl font-bold mb-1">Top states to {lens === "invest" ? "invest in" : "buy in"}</h2>
            <p className="text-xs text-stone-400 mb-4">Score out of 100, relative to other states</p>
            <ScoreBars rows={top} selected={selected} />
          </section>
          <section className="card p-8 lg:col-span-3 overflow-x-auto">
            <h2 className="font-serif text-xl font-bold mb-4">Supply, demand &amp; price (5-year)</h2>
            <table className="w-full text-sm">
              <thead><tr className="label text-left">
                <th className="pb-3">State</th><th className="pb-3 text-right">Pop.</th><th className="pb-3 text-right">Pop. growth</th>
                <th className="pb-3 text-right">Job growth</th><th className="pb-3 text-right">Price growth</th><th className="pb-3 text-right">Permits / 1k</th><th className="pb-3 text-right">Score</th>
              </tr></thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map(r => (
                  <tr key={r.code} className={r.code === selected ? "bg-amber-50/60" : ""}>
                    <td className="py-2 font-semibold"><Link href={`/app/markets?tab=housing&lens=${lens}&minPop=${minPop}&state=${r.code}`}>{r.name}</Link></td>
                    <td className="py-2 text-right">{(r.population / 1e6).toFixed(1)}M</td>
                    <td className="py-2 text-right">{r.popGrowth.toFixed(1)}%</td>
                    <td className="py-2 text-right">{r.jobGrowth.toFixed(1)}%</td>
                    <td className="py-2 text-right">{r.priceGrowth.toFixed(0)}%</td>
                    <td className="py-2 text-right">{r.permitsPer1000.toFixed(1)}</td>
                    <td className="py-2 text-right font-bold">{r.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {detail && name && (
        <div>
          <h2 className="font-serif text-2xl font-bold mb-4">{name} in detail</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <LineChartCard title="House price index" subtitle="FHFA, all-transactions (demand pressure on price)" data={detail.hpi} decimals={0} />
            <LineChartCard title="Population" subtitle="Thousands of residents (demand)" data={detail.pop} decimals={0} color="#4f46e5" />
            <LineChartCard title="Jobs" subtitle="Total nonfarm employment, thousands (demand)" data={since(detail.jobs, 10)} decimals={0} color="#059669" />
            <LineChartCard title="New homes permitted" subtitle="Monthly building permits (supply)" data={since(detail.permits, 10)} decimals={0} color="#e11d48" />
          </div>
        </div>
      )}

      <details className="text-sm text-stone-500">
        <summary className="cursor-pointer font-semibold text-ink">How the score works</summary>
        <p className="mt-3 max-w-3xl leading-relaxed">
          Each state&apos;s 5-year population growth, job growth and house-price growth, plus homes permitted per 1,000 residents in the last 12 months, are compared against all other states.
          <b> Invest</b> favors strong demand (people and jobs), price momentum and tight supply (few permits).
          <b> Buy</b> favors job growth and new supply, and penalizes fast price growth, pointing to places where a home is more likely to stay within reach.
          It is a screening tool, not a forecast. Always research the specific city and neighborhood.
        </p>
      </details>
    </div>
  );
}
