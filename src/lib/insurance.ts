// Average annual homeowners insurance premium by state. Static reference data, not a live quote.
// Source: Insurance.com, citing Quadrant Information Services, published Sept 15, 2026.
// Basis: $300,000 dwelling coverage, $300,000 liability, $1,000 deductible.
export const INSURANCE_BY_STATE: Record<string, number> = {
  AL: 3716, AK: 1492, AZ: 2397, AR: 3195, CA: 1653, CO: 5511, CT: 2132, DE: 1461, FL: 8471, GA: 2301,
  HI: 738, ID: 2412, IL: 2802, IN: 2869, IA: 3148, KS: 5289, KY: 4471, LA: 5185, ME: 1299, MD: 2242,
  MA: 2112, MI: 3071, MN: 3333, MS: 2602, MO: 3783, MT: 3221, NE: 5513, NV: 1876, NH: 1324, NJ: 1449,
  NM: 3497, NY: 1844, NC: 3799, ND: 2846, OH: 2109, OK: 5378, OR: 1647, PA: 1434, RI: 2379, SC: 2870,
  SD: 3740, TN: 3198, TX: 4582, UT: 1771, VT: 1017, VA: 1939, WA: 1766, DC: 1558, WV: 1961, WI: 1836, WY: 2075,
};
export const INSURANCE_BASIS_DWELLING = 300_000;
export const INSURANCE_SOURCE_DATE = "September 15, 2026";
export const INSURANCE_SOURCE_URL = "https://www.insurance.com/home-and-renters-insurance/home-insurance-basics/average-homeowners-insurance-rates-by-state";

// Rough estimate for a specific home: scales the state average by the home's price relative to the
// table's $300k basis, using ~70% of price as a stand-in for rebuild cost (insurance covers the
// structure, not the land). A real quote depends on the home's age, construction, roof and claims history.
export function estimateInsurance(stateAbbr: string, price: number | null) {
  const base = INSURANCE_BY_STATE[stateAbbr.toUpperCase()];
  if (base == null) return null;
  const structureValue = price && price > 0 ? price * 0.7 : INSURANCE_BASIS_DWELLING;
  const annual = Math.round((base * (structureValue / INSURANCE_BASIS_DWELLING)) / 50) * 50;
  return { annual, monthly: Math.round(annual / 12), stateAverage: base };
}
