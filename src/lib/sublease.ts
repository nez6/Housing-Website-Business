// Sublease Manager: the checklist a renter completes before renting out a room. Education, not legal advice.
export const CHECKLIST: { key: string; label: string; detail: string }[] = [
  { key: "lease", label: "I've read my lease for sublet and extra-occupant rules", detail: "Many leases restrict subletting or adding people. Look for the words sublet, assign and occupants." },
  { key: "permission", label: "I have my landlord's permission in writing", detail: "Get it by email or letter before anyone moves in. Subletting without it can be a lease violation." },
  { key: "city", label: "I've checked my city's rules on roommates and occupancy", detail: "Some places limit how many unrelated people can live together." },
  { key: "agreement", label: "I have a written roommate or sublease agreement", detail: "Rent, utilities, deposit, guests, quiet hours and what happens if someone leaves. See the templates." },
  { key: "deposit", label: "I've set deposit terms and know my state's rules", detail: "Decide the amount, where it's held and when it's returned." },
  { key: "screening", label: "I screen every roommate with the same written criteria", detail: "Consistent criteria protect you, and follow fair housing rules." },
  { key: "insurance", label: "Everyone has renter's insurance, or I've checked mine", detail: "Your policy may not cover a roommate's belongings." },
  { key: "payments", label: "Everyone knows how and when rent reaches the landlord", detail: "Pick one method, and keep a record of every payment." },
];

export const PERMISSIONS: [string, string][] = [["not_asked", "I haven't asked yet"], ["requested", "I've asked, waiting"], ["approved", "Approved in writing"]];

export const parseChecks = (json: string | null | undefined): string[] => {
  try { const a = JSON.parse(json || "[]"); return Array.isArray(a) ? a.filter((k: unknown): k is string => typeof k === "string") : []; } catch { return []; }
};
