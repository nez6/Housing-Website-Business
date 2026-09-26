// Weather by season, from Open-Meteo: free, no API key. Geocodes a city/state, then averages three
// recent years of daily history into the four meteorological seasons (Dec-Feb, Mar-May, Jun-Aug, Sep-Nov).
const DAY = 60 * 60 * 24;
const CACHE = 30 * DAY; // climate doesn't move day to day

export type GeoPoint = { lat: number; lon: number; name: string; admin1?: string };

export async function geocode(city: string, stateAbbr: string): Promise<GeoPoint | null> {
  if (!city.trim()) return null;
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&country=US`, { next: { revalidate: CACHE } });
    if (!res.ok) return null;
    const json = (await res.json()) as { results?: { latitude: number; longitude: number; name: string; admin1?: string }[] };
    const results = json.results ?? [];
    // Prefer a match in the given state, since city names repeat across states.
    const hit = results.find(r => r.admin1 && stateAbbr && STATE_NAME[stateAbbr]?.toLowerCase() === r.admin1.toLowerCase()) ?? results[0];
    return hit ? { lat: hit.latitude, lon: hit.longitude, name: hit.name, admin1: hit.admin1 } : null;
  } catch {
    return null;
  }
}

const SEASONS: [string, number[]][] = [["Winter", [12, 1, 2]], ["Spring", [3, 4, 5]], ["Summer", [6, 7, 8]], ["Fall", [9, 10, 11]]];

export type SeasonRow = { season: string; avgHigh: number; avgLow: number; avgPrecipIn: number };

export async function seasonalWeather(point: GeoPoint): Promise<SeasonRow[] | null> {
  const end = new Date(); end.setDate(end.getDate() - 10); // archive lags a few days behind today
  const start = new Date(end); start.setFullYear(start.getFullYear() - 3);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  try {
    const res = await fetch(
      `https://archive-api.open-meteo.com/v1/archive?latitude=${point.lat}&longitude=${point.lon}&start_date=${fmt(start)}&end_date=${fmt(end)}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&temperature_unit=fahrenheit&timezone=auto`,
      { next: { revalidate: CACHE } }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { daily?: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_sum: number[] } };
    const d = json.daily;
    if (!d?.time?.length) return null;
    const years = new Set(d.time.map(t => t.slice(0, 4))).size || 1;
    return SEASONS.map(([season, months]) => {
      const idx = d.time.map((t, i) => (months.includes(Number(t.slice(5, 7))) ? i : -1)).filter(i => i >= 0);
      const avg = (arr: number[]) => (idx.length ? idx.reduce((s, i) => s + (arr[i] ?? 0), 0) / idx.length : 0);
      const totalPrecipMm = idx.reduce((s, i) => s + (d.precipitation_sum[i] ?? 0), 0);
      return { season, avgHigh: Math.round(avg(d.temperature_2m_max)), avgLow: Math.round(avg(d.temperature_2m_min)), avgPrecipIn: Math.round((totalPrecipMm / years / 25.4) * 10) / 10 };
    });
  } catch {
    return null;
  }
}

const STATE_NAME: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts",
  MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota",
  OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia",
  WI: "Wisconsin", WY: "Wyoming",
};
