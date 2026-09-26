// The recommended clauses a lease can include, beyond the core terms (parties, rent, deposit, term).
// Each has its own fields, so the compiled lease reads like a real lease, not a form letter.
export type ClauseKey = "quietHours" | "keyAccess" | "petPolicy" | "guestRules" | "hoaRules" | "maintenance" | "houseChecklist";

export type LeaseClauses = {
  quietHours: { on: boolean; start: string; end: string };
  keyAccess: { on: boolean; keysIssued: number; replacementCost: number; entryNotice: number };
  petPolicy: { on: boolean; allowed: boolean; deposit: number; restrictions: string };
  guestRules: { on: boolean; maxNights: number; noticeRequired: boolean };
  hoaRules: { on: boolean; text: string };
  maintenance: { on: boolean; text: string };
  houseChecklist: { on: boolean };
};

export const DEFAULT_CLAUSES: LeaseClauses = {
  quietHours: { on: true, start: "10:00 PM", end: "7:00 AM" },
  keyAccess: { on: true, keysIssued: 2, replacementCost: 50, entryNotice: 24 },
  petPolicy: { on: false, allowed: false, deposit: 0, restrictions: "" },
  guestRules: { on: true, maxNights: 7, noticeRequired: true },
  hoaRules: { on: false, text: "" },
  maintenance: { on: true, text: "Tenant keeps the unit clean, changes light bulbs and reports repair needs promptly. Landlord handles structural, plumbing, electrical and HVAC repairs, lawn care and snow removal." },
  houseChecklist: { on: true },
};

export function parseClauses(json: string | null | undefined): LeaseClauses {
  try {
    const p = JSON.parse(json || "{}");
    const merged = { ...DEFAULT_CLAUSES } as LeaseClauses;
    for (const k of Object.keys(DEFAULT_CLAUSES) as ClauseKey[]) if (p[k]) merged[k] = { ...merged[k], ...p[k] } as never;
    return merged;
  } catch {
    return DEFAULT_CLAUSES;
  }
}

export const CLAUSE_META: { key: ClauseKey; label: string; blurb: string }[] = [
  { key: "quietHours", label: "Quiet hours", blurb: "Set hours when noise should stay down, useful when you live in the building too." },
  { key: "keyAccess", label: "Rent, keys & access", blurb: "How keys are handled, replacement cost, and notice before the landlord enters." },
  { key: "petPolicy", label: "Pet policy", blurb: "Whether pets are allowed, any pet deposit, and restrictions." },
  { key: "guestRules", label: "Guest rules", blurb: "How many nights a guest can stay before they count as an occupant." },
  { key: "hoaRules", label: "HOA rules", blurb: "If the property is in an HOA, tenants agree to follow its rules too." },
  { key: "maintenance", label: "Maintenance & household care", blurb: "Who handles what: cleaning, repairs, lawn care, filters." },
  { key: "houseChecklist", label: "Move-in checklist required", blurb: "Requires a signed move-in condition checklist before move-in (see Templates)." },
];

export type LeaseCore = {
  unit: string; landlordName: string; tenantName: string; propertyName: string; propertyAddress: string;
  rentAmount: number; dueDay: number; lateFeeAmount: number; lateFeeGraceDays: number; depositAmount: number;
  termStart: string | null; termEnd: string | null; utilitiesIncluded: string;
};

const money = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][(n % 100 >> 3) === 1 ? 0 : n % 10] || "th"}`;

// Builds the full lease text: core terms, then every enabled clause, numbered in order.
export function compileLease(core: LeaseCore, clauses: LeaseClauses): string {
  const lines: string[] = [];
  lines.push("RESIDENTIAL LEASE AGREEMENT", "");
  lines.push(`This lease is between ${core.landlordName || "[Landlord]"} ("Landlord") and ${core.tenantName || "[Tenant]"} ("Tenant"), for the property known as ${core.propertyName}${core.propertyAddress ? ` at ${core.propertyAddress}` : ""}${core.unit ? `, ${core.unit}` : ""} ("the Premises").`, "");

  let n = 1;
  lines.push(`${n++}. TERM. `, "");
  lines[lines.length - 2] += core.termEnd
    ? `This lease begins on ${core.termStart || "[start date]"} and ends on ${core.termEnd}.`
    : `This lease begins on ${core.termStart || "[start date]"} and continues month to month until ended by written notice as required by law.`;

  lines.push(`${n++}. RENT. Rent is ${money(core.rentAmount)} per month, due on the ${ordinal(core.dueDay)} of each month.${core.lateFeeAmount > 0 ? ` A late fee of ${money(core.lateFeeAmount)} applies if rent is more than ${core.lateFeeGraceDays} day${core.lateFeeGraceDays === 1 ? "" : "s"} late.` : ""}`, "");

  lines.push(`${n++}. SECURITY DEPOSIT. Tenant pays a deposit of ${money(core.depositAmount)}, held and returned as required by state law.`, "");

  lines.push(`${n++}. UTILITIES. ${core.utilitiesIncluded ? `Landlord provides: ${core.utilitiesIncluded}. All other utilities are Tenant's responsibility.` : "Utilities are Tenant's responsibility unless stated otherwise in writing."}`, "");

  if (clauses.quietHours.on) {
    lines.push(`${n++}. QUIET HOURS. Quiet hours are from ${clauses.quietHours.start} to ${clauses.quietHours.end}. Tenant will keep noise at a considerate level during these hours.`, "");
  }
  if (clauses.keyAccess.on) {
    lines.push(`${n++}. KEYS & ACCESS. Tenant receives ${clauses.keyAccess.keysIssued} key${clauses.keyAccess.keysIssued === 1 ? "" : "s"} at move-in. A lost or unreturned key costs ${money(clauses.keyAccess.replacementCost)} to replace. Landlord will give at least ${clauses.keyAccess.entryNotice} hours' notice before entering, except in an emergency.`, "");
  }
  if (clauses.petPolicy.on) {
    lines.push(`${n++}. PETS. ${clauses.petPolicy.allowed ? `Pets are allowed with a pet deposit of ${money(clauses.petPolicy.deposit)}.${clauses.petPolicy.restrictions ? ` Restrictions: ${clauses.petPolicy.restrictions}.` : ""}` : "No pets are allowed without Landlord's prior written consent."}`, "");
  }
  if (clauses.guestRules.on) {
    lines.push(`${n++}. GUESTS. Guests may stay up to ${clauses.guestRules.maxNights} consecutive night${clauses.guestRules.maxNights === 1 ? "" : "s"}.${clauses.guestRules.noticeRequired ? " Longer stays need Landlord's advance notice and consent." : ""}`, "");
  }
  if (clauses.hoaRules.on) {
    lines.push(`${n++}. HOA RULES. This property is subject to a homeowners association. Tenant agrees to follow its rules.${clauses.hoaRules.text ? ` ${clauses.hoaRules.text}` : ""}`, "");
  }
  if (clauses.maintenance.on) {
    lines.push(`${n++}. MAINTENANCE & HOUSEHOLD CARE. ${clauses.maintenance.text}`, "");
  }
  if (clauses.houseChecklist.on) {
    lines.push(`${n++}. MOVE-IN CHECKLIST. Landlord and Tenant will complete and sign a written move-in condition checklist before or at move-in, documenting the condition of the Premises.`, "");
  }

  lines.push(`${n++}. GOVERNING LAW. This lease follows the landlord-tenant law of the state where the Premises is located. Where this lease is silent, or conflicts with that law, state law controls.`, "");
  lines.push("Signed electronically by both parties, as recorded in this lease's signature history.");
  return lines.join("\n");
}
