import { getMany, latest, pctChange, type Point } from "./fred";

export const STATES: [string, string][] = [
  ["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["DC","District of Columbia"],["FL","Florida"],
  ["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],
  ["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],
  ["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],
  ["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"],
];

// FRED series per state: house price index, population (thousands), nonfarm jobs, building permits (supply).
export const stateSeries = (st: string) => ({
  hpi: `${st}STHPI`, pop: `${st}POP`, jobs: `${st}NA`, permits: `${st}BPPRIVSA`,
});

export type Lens = "invest" | "buy";

export type StateRow = {
  code: string; name: string;
  population: number;        // people
  popGrowth: number;         // % over 5 years  (demand)
  jobGrowth: number;         // % over 5 years  (demand)
  priceGrowth: number;       // % over 5 years  (appreciation)
  permitsPer1000: number;    // homes permitted in last 12 months per 1,000 residents (supply)
  score: number;             // 0-100
};

const z = (vals: number[]) => {
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length) || 1;
  return (v: number) => (v - m) / sd;
};

// invest: reward demand, appreciation and tight supply.  buy: reward jobs, new supply and slower price growth.
const WEIGHTS: Record<Lens, { pop: number; jobs: number; price: number; supply: number }> = {
  invest: { pop: 0.3, jobs: 0.25, price: 0.25, supply: -0.2 },
  buy: { pop: 0.15, jobs: 0.3, price: -0.25, supply: 0.3 },
};

export async function loadStates(lens: Lens): Promise<StateRow[]> {
  const ids = STATES.flatMap(([c]) => Object.values(stateSeries(c)));
  const data = await getMany(ids);
  const raw = STATES.flatMap(([code, name]) => {
    const s = stateSeries(code);
    const [hpi, pop, jobs, permits] = [data[s.hpi], data[s.pop], data[s.jobs], data[s.permits]];
    const popNow = latest(pop ?? [])?.value;
    const last12 = (permits ?? []).slice(-12);
    const vals = [pctChange(pop ?? [], 5), pctChange(jobs ?? [], 5), pctChange(hpi ?? [], 5)];
    if (!popNow || last12.length < 12 || vals.some(v => v === null)) return []; // skip states with incomplete data
    return [{
      code, name, population: popNow * 1000,
      popGrowth: vals[0]!, jobGrowth: vals[1]!, priceGrowth: vals[2]!,
      permitsPer1000: last12.reduce((a, p) => a + p.value, 0) / popNow,
    }];
  });
  if (raw.length === 0) return [];

  const zs = {
    pop: z(raw.map(r => r.popGrowth)), jobs: z(raw.map(r => r.jobGrowth)),
    price: z(raw.map(r => r.priceGrowth)), supply: z(raw.map(r => r.permitsPer1000)),
  };
  const w = WEIGHTS[lens];
  const composite = raw.map(r => w.pop * zs.pop(r.popGrowth) + w.jobs * zs.jobs(r.jobGrowth) + w.price * zs.price(r.priceGrowth) + w.supply * zs.supply(r.permitsPer1000));
  const min = Math.min(...composite), max = Math.max(...composite);
  return raw
    .map((r, i) => ({ ...r, score: Math.round(((composite[i] - min) / (max - min || 1)) * 100) }))
    .sort((a, b) => b.score - a.score);
}

export async function loadStateDetail(code: string): Promise<Record<"hpi" | "pop" | "jobs" | "permits", Point[]>> {
  const s = stateSeries(code);
  const d = await getMany(Object.values(s));
  return { hpi: d[s.hpi], pop: d[s.pop], jobs: d[s.jobs], permits: d[s.permits] };
}
