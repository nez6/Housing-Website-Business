// Written lesson content, keyed by month number. Merged with the outline in course.ts.
// General education only: loan programs and landlord-tenant law vary, so lessons point to licensed professionals.
export type Content = { intro: string; sections: { heading: string; text: string }[]; worksheet: string[] };

export const CONTENT: Record<number, Content> = {
  1: {
    intro: "Most people never buy because the goal is a feeling, not a number. This month you turn it into three figures: a price, the cash you need and the date you can have it.",
    sections: [
      { heading: "Start from the price, work back to the cash", text: "Pick a price range you would be comfortable owning, then multiply. Cash needed is your down payment plus closing costs plus a cushion. Owner-occupied homes with 2–4 units can often be bought with a down payment well below 20% (FHA loans allow as little as 3.5% and some conventional loans about 5%), but lower down payments usually mean mortgage insurance and a bigger monthly payment. Ask lenders which programs you actually qualify for." },
      { heading: "Closing costs and reserves are not optional", text: "Closing costs commonly run about 2–5% of the price. On top of that, keep reserves: money for the first repairs, an empty unit, and a surprise bill. A house hack works when the numbers survive a bad month, not just a good one." },
      { heading: "Debt-to-income decides your ceiling", text: "Lenders compare your monthly debts to your monthly income. Housing payment as a share of income (often around 28%) and total debts as a share of income (often around 36%, sometimes higher for certain programs) are common guideposts. Paying down a card or car loan before you apply can raise the price you qualify for more than saving another few thousand dollars." },
      { heading: "Automate the savings", text: "Decide a monthly number, set it up as an automatic transfer on payday, and keep it in a high-yield savings account so it earns interest. Then use the planner to see your date, and revisit it every month." },
    ],
    worksheet: [
      "My target price range is…",
      "My down payment percentage and dollar amount are…",
      "My total cash needed (down payment + closing costs + reserves) is…",
      "I will save $___ per month, starting on ___, which puts my date at…",
    ],
  },
  2: {
    intro: "Where you buy decides your rent, your appreciation and your risk. Doing this before you fall for a house keeps emotion out of it.",
    sections: [
      { heading: "Narrow with data, then go local", text: "Use the state ranking to see where jobs, population and building are growing and where prices have run ahead. Then narrow to a few cities or neighborhoods you can drive to. Data gets you to a shortlist. Walking the streets, and talking to local agents, lenders and landlords, gets you to a decision." },
      { heading: "Check the rental rules first", text: "Cities differ on rental registration, occupancy limits, short-term rental rules and tenant protections. A place with a great price and a rule that stops you renting the second unit is not a house hack. Read the local rules, and ask a local attorney or the city office if anything is unclear." },
      { heading: "Compare lenders on the whole deal", text: "Get quotes from at least three lenders and compare the rate, points, fees, loan program, mortgage insurance and how quickly they close. Ask each how they count rent from the other units toward your qualifying income. Many lenders count only a portion of expected rent, and the rules differ by program and lender." },
      { heading: "Get pre-approved in writing", text: "A pre-approval letter shows sellers you can close and tells you your real budget. Get it before you tour seriously, and note when it expires." },
    ],
    worksheet: [
      "My top three places to look, and why each fits me…",
      "The rental rules I need to confirm in each place…",
      "The three lenders I will call, and the questions I will ask…",
      "My pre-approved amount and the date it expires…",
    ],
  },
  3: {
    intro: "A house hack is judged by its monthly numbers, not its kitchen. This month you learn to score houses on your values and then test each finalist with real figures.",
    sections: [
      { heading: "Decide before you look", text: "Write a list of must-haves, nice-to-haves and deal-breakers, including how the space works for living in one unit and renting another: separate entrances, sound between units, parking, laundry and privacy. Scoring each house against the same list keeps a staged kitchen from making the decision for you." },
      { heading: "Run the monthly numbers", text: "For each finalist, add up the mortgage payment, property taxes, insurance, and an allowance for repairs and vacancy. Common rules of thumb are to set aside a percentage of rent for vacancy and roughly 1% of the home's value a year for maintenance, but adjust for the age and condition of the property. Then subtract the rent the other unit can realistically earn. What is left is the true monthly cost of living there." },
      { heading: "Verify the rent yourself", text: "Never rely on the rent number in the listing. Look at similar units nearby that are actually listed or recently rented, matching size, condition and location. Use the lower end of what you find when you plan." },
      { heading: "Look twice", text: "Tour finalists on a weekday and a weekend, and at a different time of day. Note noise, traffic, parking, light and how the neighbors treat their own properties." },
    ],
    worksheet: [
      "My must-haves and deal-breakers are…",
      "For finalist #1: monthly cost, realistic rent, and my cost after rent is…",
      "The rent comps I found, and the number I will plan with…",
      "The house I would choose on the numbers, and why…",
    ],
  },
  4: {
    intro: "Offers are where buyers give away money by negotiating from feeling. You will decide your limits in advance and use facts.",
    sections: [
      { heading: "Set your walk-away price first", text: "Before you make an offer, decide the highest price at which the monthly numbers still work. Write it down. If the negotiation goes past it, you walk, and that is a good outcome, not a loss." },
      { heading: "Know what each piece of the offer does", text: "Earnest money shows you are serious and is usually at risk if you back out without a valid reason. Contingencies, such as inspection, financing and appraisal, are your legal ways out. The closing date and any requests for repairs or credits are also negotiable. Understand each one, and do not give up contingencies just to win." },
      { heading: "Use an attorney or agent to protect the paperwork", text: "Requirements differ by state: some use attorneys for closings, others use title or escrow companies. Have a licensed professional review the contract before you sign. If you are not using an agent, ask the listing side what they will and will not do for you, and have your own representation for the contract." },
      { heading: "Negotiate with evidence", text: "Support your price with comparable sales, the condition of the property and what an inspection finds. Ask for what you want in writing, and keep your reasons factual and polite." },
    ],
    worksheet: [
      "My walk-away price is… and it comes from…",
      "The contingencies I will keep, and why…",
      "Who is reviewing my contract, and what will they check…",
      "My first offer, and the facts that support it…",
    ],
  },
  5: {
    intro: "Between an accepted offer and closing, you have the right to learn what you are actually buying. This is where you protect yourself from an expensive surprise.",
    sections: [
      { heading: "Inspect the house, and be there", text: "Hire a licensed inspector, and go to the inspection. Ask about the roof, foundation, electrical, plumbing, heating and cooling, and anything that affects safety. Use the report to negotiate repairs or credits, or to leave the deal if the problems are too large." },
      { heading: "Check the rental side carefully", text: "If the property has tenants, read every lease, confirm the rent, the deposit and the dates, and ask for a tenant statement confirming these. Confirm the unit can be legally rented as it is, including zoning, permits, registration and the lead-paint rules that apply to older homes." },
      { heading: "Get the right insurance", text: "Ask for quotes early. A policy for an owner-occupied house with a rented unit is different from a standard homeowner policy, and some insurers will not cover certain setups. Do not wait until the last week to find out." },
      { heading: "Protect your loan", text: "Respond to lender requests within a day, do not open new credit, do not change jobs without talking to your lender, and do not move large sums of money without a paper trail. Many closings fall apart because of avoidable changes at this stage." },
    ],
    worksheet: [
      "What the inspection found, and what I will ask the seller to do…",
      "What I need to confirm about the rental unit and the leases…",
      "My insurance quotes and what each covers…",
      "The documents my lender still needs from me, and my date to send them…",
    ],
  },
  6: {
    intro: "Closing is a checklist, and the people who do it calmly are the ones who read everything and asked questions early.",
    sections: [
      { heading: "Read the closing figures", text: "Compare the final closing statement to your lender's estimate line by line. Ask about any fee that changed or that you do not recognize. Confirm the amount you need to bring, and how to send it safely, ideally by calling a phone number you already trust rather than one in an email." },
      { heading: "Walk through the house", text: "Do a final walkthrough with your inspection report. Check that agreed repairs were done, appliances work and the property is in the condition you expected." },
      { heading: "Set up the home", text: "Transfer utilities, start your insurance, open a separate bank account for the property and change the locks. Test smoke and carbon monoxide detectors. Put your first maintenance items into the Home Manager." },
      { heading: "Plan the first 30 days", text: "Decide which repairs come first, when you will start preparing the rental unit and when you will list it. The sooner the unit is ready, the sooner it earns." },
    ],
    worksheet: [
      "Anything on my closing statement I need explained…",
      "My final walkthrough checklist…",
      "My first 30 days: repairs, unit prep and the date I will list it…",
    ],
  },
  7: {
    intro: "A rental that is legal, safe and clean rents faster, to better renters and with fewer problems. This month you make the unit ready.",
    sections: [
      { heading: "Make it legal and insured", text: "Register or license the rental if your city requires it, and confirm your insurance covers the rental use. Follow any local rules for inspections, occupancy limits and required disclosures. Ask a local attorney or your city office if you are unsure." },
      { heading: "Safety first", text: "Working smoke and carbon monoxide detectors, secure locks, safe stairs and railings, reliable heat and hot water and clear exits come before any cosmetic work. These protect the renter, and they protect you." },
      { heading: "Spend where rent responds", text: "A deep clean, fresh neutral paint, good lighting and a clear layout usually return more than expensive finishes. Compare your planned upgrades with what nearby comparable rentals offer, and do not spend more than the rent can pay back." },
      { heading: "Start the books on day one", text: "Add the property to the House Hacking Business tool and log every cost and receipt from now on, marking each as rental, shared or personal. Doing this from the start saves hours at tax time." },
    ],
    worksheet: [
      "The registration or licensing I need, and its status…",
      "My safety checklist and what still needs fixing…",
      "The improvements I will make, their cost and the rent they should support…",
    ],
  },
  8: {
    intro: "A vacant unit costs you a month's rent every month. Good pricing and an honest, clear listing shorten the wait.",
    sections: [
      { heading: "Price from comparables", text: "Find similar units in the same area, with similar size, condition and amenities, and note what they are asking and how long they have been listed. A price a little under the top of the range that fills quickly usually beats a higher price that sits empty." },
      { heading: "Write an honest listing", text: "Show every room in bright, clear photos. State the rent, deposit, lease length, what utilities are included, the pet policy, parking, laundry and the move-in date. Clear listings attract fewer unqualified inquiries." },
      { heading: "Follow fair housing law", text: "Federal law and many state and local laws protect people from discrimination in housing. Describe the unit, not the type of person you want, and do not use language that steers away any protected group. Because you live in the building, some exemptions may apply, but do not rely on them without checking with an attorney." },
      { heading: "Show it well", text: "Batch your showings into set times, and answer every inquiry the same way. Keep notes on who came and what they asked." },
    ],
    worksheet: [
      "The three comparable units I found, and my rent…",
      "My listing text, checked for fair housing…",
      "Where I will list it, and when I will hold showings…",
    ],
  },
  9: {
    intro: "Your first renter will live inside your home. Choosing by written criteria, applied the same way to everyone, protects the rent and protects you legally.",
    sections: [
      { heading: "Write your criteria before you meet anyone", text: "Decide the minimum income relative to the rent, the credit and rental history you require and the checks you will run. Write it down, share it with every applicant and apply it to everyone identically. Consistency is your best defense against a discrimination claim." },
      { heading: "Verify, do not assume", text: "Get a signed application and consent, verify income with pay stubs or offer letters, run credit and background checks through a compliant service and call previous landlords. Ask the previous landlord if rent was paid on time and whether they would rent to the person again." },
      { heading: "If you say no", text: "If you decline an applicant based on a credit report, you generally must give an adverse-action notice that names the reporting agency. Follow the rules where you live, and keep records of your decision and the reason." },
      { heading: "Choose with care", text: "Living in the same building adds a fit question, but keep the decision tied to your written criteria. Talk through your final choice and your paperwork with Natalie on one of your guided calls before you sign." },
    ],
    worksheet: [
      "My written screening criteria are…",
      "The applicants I received, and how each measured against my criteria…",
      "My decision, and the documents I collected to support it…",
    ],
  },
  10: {
    intro: "A strong lease and a documented move-in prevent most landlord-tenant disputes before they start.",
    sections: [
      { heading: "Use a lease that fits your location", text: "State and city laws set rules on deposits, notices, required disclosures and what a lease can say. Start from a state-specific template, and have a local attorney review it once. After that, you can reuse it." },
      { heading: "Handle the deposit properly", text: "Many states limit the deposit amount, require a separate account or a written receipt and set deadlines for returning it. Learn your state's rules before you collect anything." },
      { heading: "Document the move-in", text: "Walk through the unit together with a written checklist and dated photos, and have both of you sign it. This is your evidence of the unit's condition when the renter arrived." },
      { heading: "Set up rent collection", text: "Choose one clear way to collect rent, set the due date and late-fee terms in the lease and record each payment in the House Hacking Business tool as it arrives." },
    ],
    worksheet: [
      "The lease template I will use, and who reviewed it…",
      "My state's deposit rules and how I will follow them…",
      "My move-in checklist and my rent collection method…",
    ],
  },
  11: {
    intro: "The tax benefits of renting part of your home are real, and they depend on good records. This month you set up the system that produces your tax sheet.",
    sections: [
      { heading: "Classify every expense", text: "Mark each cost as rental (100% of it belongs to the rental), shared (split by the share of the home you rent) or personal (not deductible). The tool applies your rental percentage to shared costs automatically. Keep the receipt for every one." },
      { heading: "Repairs and improvements are different", text: "A repair that keeps the property working is generally deducted in the year you spend it. A capital improvement that adds value or extends the life of the property is generally depreciated over years. The tool keeps them apart, and your CPA confirms the treatment." },
      { heading: "Read your Schedule E worksheet", text: "The worksheet lists your rent and expenses by the tax form's lines, including depreciation. Use it to see your position during the year, and export the CSV for your tax preparer." },
      { heading: "Bring in a CPA", text: "Rules about depreciation, the portion of the home you rent, estimated tax payments and what happens when you sell are specific and change over time. A CPA who knows small rentals is worth the fee. This course does not replace one." },
    ],
    worksheet: [
      "The rental percentage of my home, and how I calculated it…",
      "Expenses I need to classify or find receipts for…",
      "Questions for my CPA…",
    ],
  },
  12: {
    intro: "After a year you have a working house hack. This month you make it steady, review it against your plan and choose what comes next.",
    sections: [
      { heading: "Compare the plan to the reality", text: "Put your original numbers next to your actual rent and costs. Where are you above or below? Adjust your reserves, your rent or your maintenance budget based on what really happened." },
      { heading: "Build simple systems", text: "A maintenance calendar, a repair fund, a standard way to respond to requests and reminders for lease dates keep problems small. Consistency is what makes a rental low-stress." },
      { heading: "Plan the renewal", text: "Decide well before the lease ends whether to renew and at what rent, and give the notice your lease and local law require. Keeping a good renter is usually cheaper than finding a new one." },
      { heading: "Choose your next move", text: "Some people stay put and pay down the loan, some save for a second property and some move out of the first and keep it as a rental. Use your real numbers to decide, and talk it through with your lender and a CPA." },
    ],
    worksheet: [
      "My plan vs. actual for rent, costs and cash flow…",
      "The systems I have set up, and the one I will add next…",
      "My next move, and the numbers behind it…",
    ],
  },
};
