// Starting-point templates for course members. NOT legal advice and NOT ready to sign as written:
// landlord-tenant law differs by state and city, so a local attorney must review each one before use.
export type Template = { slug: string; title: string; for: string; notes: string[]; body: string };

export const TEMPLATES_DISCLAIMER =
  "These templates are educational starting points, not legal advice, and are not a substitute for an attorney. Rules on deposits, notices, late fees, required disclosures, entry, evictions and what a lease may say differ by state and city. Have a licensed attorney in your state review and adapt each one before you use it. Fill in every [BRACKET].";

export const TEMPLATES: Template[] = [
  {
    slug: "lease",
    title: "Residential lease (you live in the building)",
    for: "Renting a unit or room in a home where you, the owner, also live.",
    notes: [
      "Check your state's required clauses and disclosures (for example security deposit rules and lead-paint disclosure for homes built before 1978).",
      "Confirm your city's rental registration, occupancy limits and late fee rules.",
      "Do not add rules that treat applicants or tenants differently based on a protected class.",
    ],
    body: `RESIDENTIAL LEASE AGREEMENT

1. PARTIES. This lease is between [LANDLORD NAME] ("Landlord") and [TENANT NAME(S)] ("Tenant").

2. PROPERTY. Landlord rents to Tenant [UNIT / ROOM DESCRIPTION] at [ADDRESS] ("Premises"). Shared areas: [KITCHEN / LAUNDRY / YARD / PARKING]. Landlord lives in the building.

3. TERM. The lease begins on [START DATE] and ends on [END DATE] [OR: continues month to month until ended by written notice of [30] days].

4. RENT. Rent is $[AMOUNT] per month, due on the [1st] of each month, paid by [METHOD] to [PAYEE]. If rent is more than [__] days late, a late fee of $[AMOUNT] applies. [CONFIRM THIS COMPLIES WITH YOUR STATE'S LATE FEE LIMITS.]

5. SECURITY DEPOSIT. Tenant pays a deposit of $[AMOUNT] (not more than your state allows). Landlord will hold it as required by [STATE] law and return it, less lawful deductions, with an itemized list within [__] days after Tenant moves out and returns the Premises.

6. UTILITIES. Landlord pays: [LIST]. Tenant pays: [LIST]. Shared utilities are split [METHOD].

7. OCCUPANTS. Only the people named above may live in the Premises. Guests staying more than [__] consecutive days require Landlord's consent.

8. USE AND CONDITION. Tenant will use the Premises as a residence, keep it clean and safe, and not damage it beyond normal wear. A move-in condition checklist signed by both parties is part of this lease.

9. QUIET ENJOYMENT AND SHARED SPACES. Both parties will respect quiet hours of [TIME] to [TIME] and keep shared areas clean. Details: [RULES].

10. REPAIRS AND MAINTENANCE. Tenant will promptly report problems to Landlord in writing. Landlord will make repairs needed to keep the Premises habitable as required by law.

11. ENTRY. Landlord may enter with [24] hours' notice, or at any time in an emergency, as [STATE] law allows.

12. PETS. [ALLOWED WITH TERMS / NOT ALLOWED]. [ASSISTANCE ANIMALS ARE NOT PETS AND ARE TREATED AS THE LAW REQUIRES.]

13. SMOKING. [POLICY].

14. INSURANCE. Landlord's insurance does not cover Tenant's belongings. Tenant is encouraged to carry renter's insurance.

15. ENDING THE LEASE. Either party must give written notice of [__] days before the end of the term or month-to-month period, as [STATE] law requires. [ADD ANY EARLY TERMINATION TERMS.]

16. DEFAULT. If Tenant fails to pay rent or breaks this lease, Landlord may pursue remedies allowed by [STATE] law, which must follow the legal notice and court process.

17. REQUIRED DISCLOSURES. [LEAD-BASED PAINT DISCLOSURE FOR PRE-1978 HOMES; OTHER STATE AND LOCAL DISCLOSURES.]

18. GOVERNING LAW AND ENTIRE AGREEMENT. This lease follows the laws of [STATE] and is the whole agreement. Changes must be in writing and signed by both parties.

Landlord: ______________________  Date: __________
Tenant:   ______________________  Date: __________`,
  },
  {
    slug: "roommate",
    title: "Roommate agreement",
    for: "Sharing a rental (or a home you own) with roommates, including the renter playbook.",
    notes: [
      "If you rent, get your landlord's written permission before adding roommates or subletting.",
      "This agreement is between roommates. It does not change your lease with the landlord.",
      "Ask a local attorney how your state treats roommates who are not on the lease.",
    ],
    body: `ROOMMATE AGREEMENT

1. PARTIES AND HOME. [NAMES] agree to share [ADDRESS] from [START DATE].

2. RENT AND UTILITIES. Total rent is $[AMOUNT]. Each roommate pays: [NAME: $__ / NAME: $__], due on the [__] of each month to [PAYEE]. Utilities are split [METHOD], paid by [PERSON].

3. DEPOSIT. Each roommate paid $[AMOUNT]. It will be returned by [WHO] within [__] days after move-out, less any agreed deductions for damage or unpaid amounts.

4. LATE OR MISSED PAYMENTS. A roommate who misses a payment will pay it within [__] days. [DESCRIBE ANY LATE FEE OR WHAT HAPPENS IF PAYMENTS STOP.]

5. LEAVING EARLY. A roommate who leaves must give [__] days' written notice and help find a replacement who is approved by everyone [AND BY THE LANDLORD IF REQUIRED].

6. NEW ROOMMATES. New roommates must be approved by all roommates [AND THE LANDLORD], and sign this agreement.

7. SHARED SPACES AND CHORES. [CHORE SCHEDULE]. Quiet hours are [TIME] to [TIME]. Common areas are kept clean and free of personal clutter.

8. GUESTS. Overnight guests are limited to [__] nights per [WEEK/MONTH] and require notice to [PEOPLE].

9. FOOD, ITEMS AND PARKING. [WHAT IS SHARED VS. PERSONAL, AND PARKING ARRANGEMENTS].

10. PETS AND SMOKING. [POLICY, CONSISTENT WITH THE LEASE].

11. DISPUTES. Roommates will talk first, then use [A MEDIATOR / A HOUSE MEETING] before involving anyone else.

12. THE LEASE COMES FIRST. If this agreement conflicts with the lease, the lease controls, and roommates must follow it.

Signed:
[NAME] ______________________  Date: __________
[NAME] ______________________  Date: __________`,
  },
  {
    slug: "move-in",
    title: "Move-in condition checklist",
    for: "Documenting the unit's condition on the day a tenant or roommate moves in.",
    notes: [
      "Take dated photos of every item, and attach them.",
      "Both parties sign and each keeps a copy.",
    ],
    body: `MOVE-IN CONDITION CHECKLIST

Address / unit: [ADDRESS]      Move-in date: [DATE]
Landlord: [NAME]      Tenant: [NAME]

For each item, write the condition (Good / Fair / Damaged) and any notes. Attach dated photos.

ROOM: [Bedroom / Living room / Kitchen / Bathroom / Hallway / Other]
- Walls and paint: ______
- Floors: ______
- Windows and screens: ______
- Doors and locks: ______
- Lights and outlets: ______
- Appliances (kitchen): ______
- Fixtures and plumbing (bathroom / kitchen): ______

SAFETY
- Smoke detectors tested: [YES / NO]
- Carbon monoxide detectors tested: [YES / NO]
- Keys given: [NUMBER]

METERS: Electric ______  Gas ______  Water ______

Tenant signature: ______________________  Date: __________
Landlord signature: ____________________  Date: __________`,
  },
  {
    slug: "screening",
    title: "Screening criteria sheet",
    for: "Writing down how you will judge every applicant, before you meet anyone.",
    notes: [
      "Apply the same criteria to every applicant in the same way, and keep records.",
      "If you decline someone based on a credit report, follow the adverse-action notice rules.",
      "Check your state and city for limits on screening (for example on criminal history, source of income and fees).",
    ],
    body: `RENTAL SCREENING CRITERIA (given to every applicant)

Unit: [ADDRESS / UNIT]      Rent: $[AMOUNT]      Available: [DATE]

We apply these standards to every applicant the same way.

1. INCOME. Verifiable gross monthly income of at least [__] times the monthly rent, shown by [PAY STUBS / OFFER LETTER / BANK STATEMENTS].

2. CREDIT. We review a credit report obtained with your written consent. We look for [YOUR STANDARD, e.g., minimum score or no recent collections].

3. RENTAL HISTORY. We contact your previous landlord(s) about on-time payment and lease compliance. [PERIOD REVIEWED].

4. IDENTITY. A valid government ID.

5. OCCUPANCY. Number of occupants allowed: [__].

6. BACKGROUND. [ONLY WHAT YOUR STATE AND CITY ALLOW, APPLIED TO EVERYONE].

7. APPLICATION FEE. $[AMOUNT] (not more than your state allows, used only for screening costs).

We do not discriminate on the basis of race, color, national origin, religion, sex, familial status, disability or any other class protected by federal, state or local law.

If we decline your application because of information in a consumer report, we will tell you and give you the name of the reporting agency.

APPLICANT LOG (for your own records)
Applicant | Date | Meets income | Meets credit | Rental history | Decision | Reason`,
  },
];
