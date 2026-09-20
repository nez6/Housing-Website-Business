import { type ProductKey } from "@/lib/products";

// Small, static previews of each product. Figures are examples, not customer data.
const Frame = ({ title, children, tone }: { title: string; children: React.ReactNode; tone: string }) => (
  <div className="relative">
    <div className={`absolute -inset-4 rounded-[2.5rem] ${tone} opacity-60 blur-2xl`} aria-hidden />
    <div className="relative bg-white rounded-3xl border border-stone-200 shadow-xl shadow-stone-200/60 p-7">
      <div className="flex items-center gap-1.5 mb-5">
        <span className="w-2.5 h-2.5 rounded-full bg-stone-200" /><span className="w-2.5 h-2.5 rounded-full bg-stone-200" /><span className="w-2.5 h-2.5 rounded-full bg-stone-200" />
        <span className="ml-3 text-[11px] font-semibold text-stone-400 uppercase tracking-widest">{title}</span>
      </div>
      {children}
      <p className="mt-5 text-[10px] text-stone-300">Example data</p>
    </div>
  </div>
);

const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <div className="h-2 bg-stone-100 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} /></div>
);

function Budget() {
  return (
    <Frame title="Budget Planner" tone="bg-emerald-200">
      <p className="label mb-1">Down payment fund</p>
      <p className="font-serif text-4xl font-bold">$40,000 <span className="text-base font-sans font-normal text-stone-400">of $115,000</span></p>
      <div className="my-4"><Bar pct={35} color="bg-emerald-500" /></div>
      <p className="text-xs text-stone-500 mb-6">At $2,500 a month, you&apos;re ready in <b>30 months</b>.</p>
      {[["Housing", 1800, 2000], ["Food", 640, 800], ["Travel", 310, 300]].map(([n, a, l]) => (
        <div key={n as string} className="mb-3">
          <div className="flex justify-between text-xs mb-1"><span className="font-semibold">{n}</span><span className={(a as number) > (l as number) ? "text-rose-500 font-semibold" : "text-stone-400"}>${a} / ${l}</span></div>
          <Bar pct={Math.min(((a as number) / (l as number)) * 100, 100)} color={(a as number) > (l as number) ? "bg-rose-500" : "bg-emerald-500"} />
        </div>
      ))}
    </Frame>
  );
}

function Markets() {
  const rows: [string, number][] = [["South Carolina", 100], ["Florida", 98], ["Nevada", 96], ["Texas", 92], ["North Carolina", 89]];
  return (
    <Frame title="Market Analytics" tone="bg-indigo-200">
      <p className="label mb-4">Top states to invest in</p>
      <div className="space-y-3">
        {rows.map(([n, v]) => (
          <div key={n} className="flex items-center gap-3 text-xs">
            <span className="w-28 font-semibold">{n}</span>
            <div className="flex-1"><Bar pct={v} color="bg-indigo-500" /></div>
            <span className="w-7 text-right text-stone-400">{v}</span>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="bg-stone-50 rounded-2xl p-3"><p className="label">30-yr rate</p><p className="font-serif text-xl font-bold">6.95%</p></div>
        <div className="bg-stone-50 rounded-2xl p-3"><p className="label">Unemployment</p><p className="font-serif text-xl font-bold">4.1%</p></div>
      </div>
    </Frame>
  );
}

function House() {
  const stages: [string, boolean][] = [["Put an offer in", true], ["Lender pre-approval", true], ["Due diligence", false], ["Get ready for close", false], ["Furnish the home", false]];
  return (
    <Frame title="Get The House" tone="bg-amber-200">
      <div className="flex items-end justify-between mb-2"><p className="label">Your pipeline</p><p className="font-serif text-2xl font-bold">40%</p></div>
      <Bar pct={40} color="bg-gold" />
      <ul className="mt-5 space-y-3">
        {stages.map(([n, done], i) => (
          <li key={n} className="flex items-center gap-3 text-sm">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${done ? "bg-emerald-500 text-white" : "bg-stone-100 text-stone-400"}`}>{done ? "✓" : i + 1}</span>
            <span className={done ? "text-stone-400 line-through" : "font-semibold"}>{n}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs bg-amber-50 text-amber-900 rounded-xl px-3 py-2">Up next: get the appraisal and choose an inspector.</p>
    </Frame>
  );
}

function Business() {
  return (
    <Frame title="House Hacking Business" tone="bg-rose-200">
      <p className="label mb-3">2025 tax sheet</p>
      <div className="space-y-2 text-sm">
        {[["Rents received", "$12,000", ""], ["Mortgage interest (50% share)", "$5,000", ""], ["Repairs (rental only)", "$800", ""], ["Depreciation", "$5,873", ""]].map(([a, b]) => (
          <div key={a} className="flex justify-between border-b border-stone-100 pb-2"><span>{a}</span><span className="font-semibold">{b}</span></div>
        ))}
        <div className="flex justify-between pt-1 font-bold"><span>Net rental income</span><span>$327</span></div>
      </div>
      <div className="mt-5 flex items-center gap-2 text-xs text-stone-500">
        <span className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold">3 receipts attached</span>
        <span>Download CSV for your accountant</span>
      </div>
    </Frame>
  );
}

function Home() {
  const tasks: [string, string, boolean][] = [["Change HVAC filter", "Utility", false], ["Wipe down kitchen", "Kitchen", true], ["Test smoke alarms", "Whole home", false], ["Water the garden", "Garden", true]];
  return (
    <Frame title="Home Manager" tone="bg-teal-200">
      <p className="label mb-4">This week</p>
      <ul className="space-y-3">
        {tasks.map(([t, area, done]) => (
          <li key={t} className="flex items-center gap-3">
            <span className={`w-5 h-5 rounded-md border-2 flex items-center justify-center text-[10px] text-white ${done ? "bg-teal-500 border-teal-500" : "border-stone-300"}`}>{done ? "✓" : ""}</span>
            <span className={`flex-1 text-sm ${done ? "line-through text-stone-300" : "font-semibold"}`}>{t}</span>
            <span className="text-[11px] text-stone-400">{area}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
        <div className="bg-stone-50 rounded-2xl p-3"><p className="label mb-1">Have</p><p className="font-semibold">Standing desk</p></div>
        <div className="bg-stone-50 rounded-2xl p-3"><p className="label mb-1">Want</p><p className="font-semibold">Dining table</p></div>
      </div>
    </Frame>
  );
}

const MOCKS: Record<ProductKey, () => React.JSX.Element> = { budget: Budget, markets: Markets, house: House, business: Business, home: Home };
export function ProductMock({ product }: { product: ProductKey }) {
  const M = MOCKS[product];
  return <M />;
}
