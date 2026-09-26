// HUD USER API: government Area Median Income (AMI) data, used only as rough, state-level context
// next to the rate check ("many down payment assistance programs cap eligibility around 80-120% of AMI").
// Optional: only runs if HUD_API_KEY is set (free token from https://www.huduser.gov/hudapi/public/register).
// There is no public fallback without a key, unlike FRED, so this quietly returns null until one is set.
const DAY = 60 * 60 * 24;

export type StateIncomeLimits = { stateAbbr: string; medianFamilyIncome: number; counties: number };

// Tries several field-name variants because this has not been exercised against a live token yet;
// confirm the shape against a real response once HUD_API_KEY is set, and adjust the keys below if it differs.
function readIncome(row: Record<string, unknown>): number | null {
  for (const k of ["median_income", "Median_Income", "median_family_income", "mfi_income", "il50_p4", "median"]) {
    const v = row[k];
    if (typeof v === "number" && v > 0) return v;
    if (typeof v === "string" && Number.isFinite(parseFloat(v))) return parseFloat(v);
  }
  return null;
}

export async function stateIncomeLimits(stateAbbr: string): Promise<StateIncomeLimits | null> {
  const key = process.env.HUD_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`https://www.huduser.gov/hudapi/public/il/statedata/${stateAbbr}`, {
      headers: { Authorization: `Bearer ${key}` },
      next: { revalidate: DAY },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { counties?: Record<string, unknown>[] } };
    const counties = json.data?.counties ?? [];
    const values = counties.map(readIncome).filter((v): v is number => v != null);
    if (values.length === 0) return null;
    return { stateAbbr, medianFamilyIncome: Math.round(values.reduce((a, b) => a + b, 0) / values.length), counties: values.length };
  } catch {
    return null; // network or parsing issue: the free test still works without this section
  }
}

export const stateSlug = (name: string) => name.toLowerCase().replace(/\s+/g, "-");
export const hudStateAssistanceUrl = (name: string) => `https://www.hud.gov/states/${stateSlug(name)}-assistance-by-county`;
