// FRED (Federal Reserve Economic Data) client.
// With FRED_API_KEY set it uses the official API; otherwise it falls back to FRED's public CSV download.
// Every series is cached for 24 hours.
export type Point = { date: string; value: number };

const START = "2010-01-01";
const DAY = 60 * 60 * 24;

async function fetchRetry(url: string, tries = 3): Promise<Response | null> {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { next: { revalidate: DAY } });
      if (res.ok) return res;
      if (res.status !== 429 && res.status < 500) return null;
    } catch { /* retry */ }
    await new Promise(r => setTimeout(r, 500 * 2 ** i));
  }
  return null;
}

export async function getSeries(id: string): Promise<Point[]> {
  const key = process.env.FRED_API_KEY;
  if (key) {
    const res = await fetchRetry(`https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${key}&file_type=json&observation_start=${START}`);
    if (!res) return [];
    const json = (await res.json()) as { observations?: { date: string; value: string }[] };
    return (json.observations ?? []).map(o => ({ date: o.date, value: parseFloat(o.value) })).filter(p => Number.isFinite(p.value));
  }
  const res = await fetchRetry(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${START}`);
  if (!res) return [];
  return (await res.text()).trim().split("\n").slice(1)
    .map(line => { const [date, v] = line.split(","); return { date, value: parseFloat(v) }; })
    .filter(p => Number.isFinite(p.value));
}

// Fetch many series with limited concurrency to stay under FRED's rate limits.
export async function getMany(ids: string[], concurrency = 8): Promise<Record<string, Point[]>> {
  const out: Record<string, Point[]> = {};
  let next = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < ids.length) {
      const id = ids[next++];
      out[id] = await getSeries(id);
    }
  }));
  return out;
}

export const latest = (s: Point[]) => s[s.length - 1];

// Percent change from ~`years` before the latest point to the latest point.
export function pctChange(s: Point[], years: number): number | null {
  const end = latest(s);
  if (!end) return null;
  const target = new Date(end.date);
  target.setFullYear(target.getFullYear() - years);
  const t = target.toISOString().slice(0, 10);
  const start = [...s].reverse().find(p => p.date <= t);
  return start && start.value > 0 ? ((end.value - start.value) / start.value) * 100 : null;
}

// Year-over-year % change for a monthly index (e.g. CPI).
export function yoy(s: Point[]): Point[] {
  return s.slice(12).map((p, i) => ({ date: p.date, value: ((p.value - s[i].value) / s[i].value) * 100 }));
}

export const since = (s: Point[], years: number) => {
  const cut = new Date(); cut.setFullYear(cut.getFullYear() - years);
  const c = cut.toISOString().slice(0, 10);
  return s.filter(p => p.date >= c);
};

// Weekly 30-year mortgage rate minus the 10-year Treasury yield on the same (or the last earlier) day.
// Mortgage rates track the 10-year yield far more closely than the Fed's own rate, so this gap is what lenders add on top.
export function spread(mortgage: Point[], treasury10: Point[]): Point[] {
  const out: Point[] = [];
  let j = 0;
  for (const m of mortgage) {
    while (j + 1 < treasury10.length && treasury10[j + 1].date <= m.date) j++;
    if (treasury10[j] && treasury10[j].date <= m.date) out.push({ date: m.date, value: m.value - treasury10[j].value });
  }
  return out;
}
