// FBI crime data, state-level. Optional: needs a free data.gov key (CRIME_DATA_API_KEY), the same
// pattern as HUD_API_KEY. Without a key this quietly returns null and the page links to the FBI's
// own tool instead. The exact response shape has not been exercised against a live key yet;
// confirm the field names below once CRIME_DATA_API_KEY is set, and adjust if the API differs.
const DAY = 60 * 60 * 24;

export type StateCrime = { stateAbbr: string; year: number; violentPer100k: number; propertyPer100k: number };

function readRate(row: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const v = row[k];
    if (typeof v === "number" && v >= 0) return v;
    if (typeof v === "string" && Number.isFinite(parseFloat(v))) return parseFloat(v);
  }
  return null;
}

export async function stateCrime(stateAbbr: string): Promise<StateCrime | null> {
  const key = process.env.CRIME_DATA_API_KEY;
  if (!key) return null;
  try {
    const [violent, property] = await Promise.all(
      ["violent-crime", "property-crime"].map(offense =>
        fetch(`https://api.usa.gov/crime/fbi/cde/summarized/state/${stateAbbr}/${offense}?type=counts&from=2019&to=2023&api_key=${key}`, { next: { revalidate: 30 * DAY } })
          .then(r => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    );
    if (!violent || !property) return null;
    const latestOf = (json: { results?: Record<string, unknown>[]; data?: Record<string, unknown>[] }) => {
      const rows = json.results ?? json.data ?? [];
      return rows[rows.length - 1];
    };
    const v = latestOf(violent), p = latestOf(property);
    const vRate = v && readRate(v, ["rate", "actual", "violent_crime"]);
    const pRate = p && readRate(p, ["rate", "actual", "property_crime"]);
    if (vRate == null || pRate == null) return null;
    const year = v && (typeof v.data_year === "number" ? v.data_year : typeof v.year === "number" ? v.year : 2023);
    return { stateAbbr, year: year ?? 2023, violentPer100k: vRate, propertyPer100k: pRate };
  } catch {
    return null;
  }
}

export const FBI_CDE_URL = "https://cde.ucr.cjis.gov/";
