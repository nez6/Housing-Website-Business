# Market Analysis: The Future House Hackers

Prepared September 19, 2026. Product facts come from the code (`src/lib/products.ts`, `offers.ts`, `landing.ts`, `program.ts`). Market facts come from the web sources listed at the end, and the economic figures in sections 5 and 6 come from my own calculations on FRED data (downloaded Sept 19, 2026). Anything marked **(estimate)** is my own reasoning, not a sourced figure. Please verify those before using them in a pitch.

## 1. What the product is

A guided journey for someone buying a small multifamily home, living in one unit and renting the rest ("house hacking"). It has five tools, one per step:

| Step | Tool | Monthly price |
|---|---|---|
| 1. Know your number | Budget Planner | $9 |
| 2. Choose your place | Market Analytics (FRED data, state ranking, down payment and debt planner) | $19 |
| 3. Make the purchase | Get The House (offer-to-close pipeline) | $29 |
| 4. Make it pay | House Hacking Business (cost and receipt tracking, rent, Schedule E worksheet and CSV) | $24 |
| 5. Run it well | Home Manager (chores, maintenance, have/want catalog) | $9 |

All five separately cost **$90/month**. There are two one-time offers:

- **Lifetime, $2,000.** It breaks even against the subscriptions in 23 months.
- **Program, $6,000.** It adds a private community, personal guidance from the founder, and a 12-month roadmap.

## 2. Target customer

**Primary:** first-time or early-stage buyers who are financially capable but new to real estate. The demo persona is an operations leader earning $180k with $40k saved. They are priced out of, or wary of, a conventional single-family purchase.

**Secondary:** existing owners who want to start renting space and need tax and cost tracking.

The copy speaks to busy professionals who want a process and structure, not a course of theory. That is a real gap between free content (BiggerPockets, YouTube) and expensive mastermind programs.

## 3. Market size

I did not find a sourced total for "house hacking" spending. The funnel below is built from sourced anchors plus assumptions **(estimate)**.

- Only about **21% of home buyers are first-timers**, a record low, and their median age is **40** (NAR, 2025 profile). Before 2008 the share was about 40%.
- U.S. existing home sales are roughly 4 million a year **(estimate, not verified in this research)**. First-timers are therefore around 0.8 to 0.9 million buyers a year.
- Only a small fraction of buyers purchase 2–4 unit owner-occupied properties. I would guess low single-digit percent, or on the order of 100,000 buyers a year **(estimate)**. Add people who intend to house hack a single-family home by renting rooms, and the interested pool is perhaps a few hundred thousand a year.
- Add current owners who want to start renting space. That is a larger but harder-to-reach group.

**Rough revenue sizing (estimate):** if 200,000 people a year are serious house-hack buyers and you reach 0.5% of them, that is 1,000 customers. At $600 average first-year revenue that is about $0.6M. At a 10% Program or Lifetime mix it is several times that. It is a solid **niche business**, not a venture-scale market, unless the audience widens to all first-time buyers or all small landlords.

## 4. Market conditions right now

- **Affordability is the pain.** The 30-year mortgage rate is **6.95%** (Freddie Mac, Sept 17, 2026), the highest in about 20 months and up 69 bp from a year ago. Rate pressure pushes buyers to look for ways to offset the payment. That is the house-hacking pitch, and it is the strongest tailwind.
- **Buyers are getting older and rarer.** A shrinking first-time cohort means each one is worth more to reach, but the pool is smaller. Some analysts dispute NAR's age of 40 and put the typical first-timer's age in the low 30s.
- **Illustrative economics work.** One 2026 source cites a $425k duplex on an FHA loan at about $3,200–$3,500 a month, dropping to about $1,400–$1,700 after renting the other unit for $1,800. Your own case study makes the same argument, and it uses the same 6.95% rate.

## 5. The economy and mortgage rates

**Why this matters to the product.** The monthly payment is what keeps people from buying, and house hacking is a way to offset it. So the size of the mortgage rate, and what moves it, decides how many people are looking for a strategy like yours.

**The theory.** The Federal Reserve tries to slow the economy when inflation is high, and support it when the economy weakens. It does this mainly by moving the federal funds rate, the rate banks charge each other for overnight loans. (The Fed's rate on loans it makes directly to banks is the "primary credit" or discount rate, and it sits just above the federal funds rate.) Higher rates make borrowing more expensive for banks, companies and households. Companies invest and hire less, spending cools and inflation eases. Lower rates do the opposite. The same logic applies to every market: cars, stocks, and housing.

**What we tested.** Using monthly FRED data from 1990 to 2026 (series listed in Sources), we compared the 30-year mortgage rate with the federal funds rate, the 10-year Treasury yield, inflation, unemployment and real GDP growth.

| Compared with the 30-year mortgage rate | Correlation (1990–2026) |
|---|---|
| 10-year Treasury yield | **0.98** |
| Federal funds rate | **0.87** |
| Inflation (CPI, year over year) | 0.25 |
| Unemployment rate | −0.18 |
| Real GDP growth (year over year) | 0.15 |

**Findings**
1. **Mortgage rates follow the 10-year Treasury yield far more closely than the Fed's rate.** The correlation with the 10-year is 0.98 and holds in every period we checked (0.98 in 1990–2007, 0.93 in 2008–2021, 0.90 in 2022–2026). The Fed rate's correlation was 0.70, 0.38 and 0.89 in those same periods. It was weakest in 2008–2021 when the Fed held rates near zero while mortgage rates still moved.
2. **There is no visible delay between the Fed's rate and mortgage rates.** If the Fed's moves fed through with a lag, the correlation would rise as we shift the Fed series later. It does the opposite: 0.87 at zero lag, 0.84 at six months, 0.80 at 12 months and 0.67 at 24 months. For six-month changes, the correlation is 0.45 at zero lag and about 0.15 to 0.2 at any lag from three to twelve months. Mortgage rates move with expectations of what the Fed will do, not after it does it.
3. **The 2022–2024 cycle shows this.** Mortgage rates were 2.73% in Jan 2021 with the federal funds rate at 0.09%. By March 2022 the mortgage rate was already 4.17% while the Fed rate was still 0.20% and inflation was 8.6%. Mortgage rates peaked at 7.62% (monthly average, Oct 2023), the same month as the 10-year yield. That was months before the Fed began cutting from its 5.3% plateau.
4. **Fed cuts do not automatically lower mortgage rates.** The federal funds rate has fallen from about 5.3% to 3.63% (Aug 2026), but the 10-year yield rose from 3.7% (Sept 2024) to 4.7%, and the 30-year mortgage rate is still 6.95% in the latest weekly reading (Freddie Mac, Sept 17, 2026).
5. **The gap between mortgage rates and the 10-year yield has widened.** It averaged 1.6 percentage points from 1990 to 2007 and about 2.4 since 2022, which adds roughly 0.8 points to a buyer's rate on top of what Treasuries are doing.
6. **Inflation, unemployment and GDP show weak direct links in a 36-year sample.** Inflation and mortgage rates both drifted down from 1990 to 2021, which dilutes the relationship, and we see the connection mostly in the 2021–2023 surge. This is correlation, not proof of cause. It should be read alongside the theory above, not instead of it.

**Practical meaning for buyers and for the business**
- To predict mortgage rates, watch the **10-year Treasury yield**, not the Fed's meeting headlines.
- A "rate cut" in the news may not lower a buyer's mortgage. This is one reason to plan for today's payment, and to look for ways to offset it, such as house hacking.
- **Product idea:** add the 10-year yield and the mortgage-minus-10-year spread to the Market Analytics tab, next to the mortgage rate and federal funds charts.

## 6. Generation factors

Younger buyers face larger debt loads, higher prices and higher rates than earlier generations. We compared the same measures across time.

| Measure | Then | Now | Change |
|---|---|---|---|
| Student loans outstanding | $481B (Q1 2006) | $1.78T (Q4 2024, latest data) | about 3.7× |
| Revolving credit (mostly credit cards) | $214B (Jan 1990) | $1.36T (Jul 2026) | about 6.4× |
| Median household income | $29,940 (1990) | $87,460 (2024) | 2.9× nominal; +30% after inflation |
| Median home sales price | $123,900 (Q1 1990) | $410,700 (Q2 2026) | about 3.3× |
| Price-to-income ratio | 4.1 | 4.7 | modestly worse |

**Affordability over time.** We calculated the principal-and-interest payment on the median home with 20% down and a 30-year loan at each year's average mortgage rate, as a share of median household income (excluding taxes and insurance):

| Year | Payment as a share of income |
|---|---|
| 1990 | 34.6% |
| 2000 | 28.3% |
| 2010 | 23.4% |
| 2019 | 22.1% |
| 2021 | 19.6% |
| 2024 | 31.6% |
| 2025 | 30.8% |
| Now | about 29% |

**Findings**
1. **The affordability window of 2010–2021 closed.** Payments took about 20–23% of income when rates were low, and about 30% today, close to 1990 levels. Most of the change came from the rate (2.7% in 2021 vs. about 6.7–7% now), and the rest from higher prices, which is why the 10-year yield matters so much.
2. **Down payments are the bigger barrier now.** 20% down on the median home is about $82,000, close to a full year of median household income, which makes saving for it the hardest step for younger buyers. It is what the free down payment planner and the house-hacking savings playbook are built to shorten.
3. **Credit card and student debt have grown much faster than income.** Revolving credit is 6.4× its 1990 level and student loans are 3.7× their 2006 level, while income is 2.9× nominal.
4. **But the data does not confirm that debt is the main thing blocking homeownership.** Households' total debt payments as a share of disposable income (Fed series TDSP) fell from 14.8% (2005) to 11.2% (Q1 2026), near the low end of the historical range. Debt is concentrated among specific people, so an aggregate measure can hide that. To test the claim about this generation, we would need data broken down by age, such as the Federal Reserve's Survey of Consumer Finances or the New York Fed's household debt reports. Until then, the safest claim is that debt makes qualifying harder for people who carry it, since it raises their debt-to-income ratio.

**Practical meaning:** these results support the product's focus on saving the down payment faster, lowering the monthly cost through rent, and knowing your debt-to-income ratio before you look at houses.

## 7. Competitive landscape

| Segment | Examples | Price | Relation to you |
|---|---|---|---|
| Free content and communities | BiggerPockets, YouTube, Reddit | Free / low | Awareness source and your main "why pay" obstacle |
| Rental accounting software | Stessa (free Essentials, Schedule E export; Manage $144–180/yr), Baselane (free Core plan with Schedule E reports), Landlord Studio (free plan; Pro from $12/mo) | Free to about $30/mo | Direct competitor to **House Hacking Business** ($24/mo) |
| Courses | Self-paced $30–$300/mo range; Roofstock Academy $999/yr | Hundreds of dollars | Competitor to the tools plus roadmap |
| Coaching and masterminds | Subto tiers $7,800–$19,000; group coaching roughly $97–$600 | Thousands | Competitor to the **$6,000 Program**. You sit at the low end. |
| Mortgage and home-buying apps | Lender portals, Zillow, Redfin | Free | Cover search and financing, not the process or the rental business |

**Where you differ:** nobody in this list covers the whole journey (budget → market → purchase → rental business → home) in one place with house-hack-specific logic. Examples are the shared vs. rental cost split, the mid-month depreciation convention in the Schedule E worksheet, and a state ranking built on live FRED data.

## 8. SWOT

**Strengths**
- A coherent end-to-end narrative that competitors do not tell.
- Real analytical substance: FRED state ranking, a tax worksheet with depreciation, a CSV export.
- Founder story and credibility (Natalie bought a house herself).
- Low cost to run today. FRED data is free and the stack is light.
- Flexible packaging: monthly, lifetime and coached tiers.

**Weaknesses**
- **No real customer proof yet.** The only testimonial is the founder's, and the case study is labeled illustrative. For a $2,000–$6,000 purchase, this is the largest conversion risk.
- The business tool competes with free products (Stessa, Baselane) that already export Schedule E.
- The Program depends on the founder's personal time, so it does not scale.
- SQLite and local disk storage mean it is not production-ready (the README says so).
- Refund policy and terms are not written yet.

**Opportunities**
- Rate pain plus affordability anxiety makes offsetting the mortgage an easy story.
- Partnerships: mortgage brokers, real estate attorneys, CPAs, and credit unions that serve first-time buyers.
- A free lead magnet, such as the down payment and debt planner or the state ranking, to feed paid tiers.
- A cheaper "starter bundle" (for example Budget + Markets) to convert the price-sensitive.
- Adjacent audiences: small landlords, BRRRR investors, people in high-cost cities.

**Threats**
- Free tools and creator content keep improving.
- Rates and prices can freeze the buyer pool, and a buyer who stalls has no reason to keep paying.
- Regulatory and reputational risk on results claims ("buy your home in 6 months", "runs itself"). Earnings and outcome claims draw FTC scrutiny, and tax content raises unauthorized-practice concerns. Keep the disclaimers and get the attorney review the README already lists.
- Churn is structural. Once someone buys, they no longer need the "Get The House" tool.

## 9. Pricing observations

1. **$2,000 lifetime is the anchor, and it is aggressive.** You would be charging once for tools with ongoing costs (data, hosting, support). Breaking even at 23 months versus subscriptions makes it a good deal for the buyer, but it loses the recurring-revenue upside. Consider a cap on support or a "lifetime of the current version" clause, and think about whether $2,000 is a real tier or mainly an anchor that makes the Program look reasonable.
2. **The tools are cheap relative to the outcomes.** A $29 pipeline for a purchase worth hundreds of thousands of dollars is underpriced if value-based. The purchase-stage tool is only used for a few months, so a one-time or short-term price might fit better than a monthly subscription.
3. **The $6,000 Program is priced below the coaching market** ($7,800–$19,000 for comparable programs), which is reasonable for a first cohort, but confirm you can deliver personal support at the number of seats you sell. Cap cohort size.
4. **A "journey pass"** priced by phase (for example, a 12-month plan around $299–$499) would sit between the $90/month stack and the $2,000 lifetime and may convert better.

## 10. Recommendations

1. **Collect real proof first.** Even 3–5 early buyers with permission-based results will do more than any copy change.
2. **Lead with the free planner.** Make the down payment and debt planner publicly usable with an email gate, and use it to feed the funnel.
3. **Reposition the business tool** from "Schedule E tracker" to "house-hack cost split and tax sheet." Stessa and Baselane do not model rental vs. shared vs. personal use with depreciation for owner-occupied units. That is your defensible piece.
4. **Test a middle-price bundle** between $90/month and $2,000.
5. **Build distribution partnerships** with attorneys, CPAs and lenders who already meet first-time buyers.
6. **Fix launch blockers**: move to Postgres and object storage, write the refund policy and terms, and have counsel review outcome claims.
7. **Validate the market size** with a small paid-ads or landing-page test before investing heavily in more features.

## 11. Next research steps

- **Will there be enough housing when the baby boomers leave?** Estimate how many homes will change hands over the next 30 years, using Census age-of-householder and homeownership data, and compare it with new construction and household formation.
- **How many of the boomers' homes will be left for Millennials, Gen Z and Gen Alpha?** Look at how many will be inherited, kept as rentals or sold to investors, and where they are located (many are in places younger buyers do not want to live).
- **Break the generation analysis down by age**, using the Survey of Consumer Finances and New York Fed data, so the debt claims in section 6 can be tested directly.
- **Add the 10-year yield and the mortgage spread** to the Market Analytics tab so buyers see what really drives their rate.

## Sources

- [NAR: first-time buyer share falls to 21%, median age 40](https://www.nar.realtor/press-releases/first-time-home-buyer-share-falls-to-historic-low-of-21-median-age-rises-to-40)
- [Marketplace: the aging first-time homebuyer](https://www.marketplace.org/story/2026/04/17/firsttime-homebuyers-keep-getting-older)
- [National Mortgage Professional: rookie buyer age dispute](https://nationalmortgageprofessional.com/news/whats-rookie-home-buying-age-not-40-new-analysis-shows)
- [Freddie Mac: mortgage rates average 6.95%](https://www.globenewswire.com/news-release/2026/09/17/3364253/0/en/mortgage-rates-average-6-95.html)
- [Real estate coaching cost guide, 2026](https://www.jamilacademy.com/blog/how-much-does-real-estate-coaching-cost)
- [Best real estate investing coaching programs 2026](https://dealrun.ai/blog/best-real-estate-coaching)
- [House hacking strategies 2026 (AmeriSave)](https://www.amerisave.com/learn/house-hacking-strategies-that-actually-work)
- [Baselane: landlord software comparison](https://www.baselane.com/resources/15-best-landlord-software-platforms)
- [Landlord Studio: best rental management software](https://www.landlordstudio.com/blog/best-rental-property-management-software)
- [Landlord Tech Lab: Landlord Studio vs Stessa](https://landlordtechlab.com/compare/landlord-studio-vs-stessa)
- FRED series used in sections 5 and 6 (St. Louis Fed): MORTGAGE30US, FEDFUNDS, DGS10, CPIAUCSL, UNRATE, GDPC1, SLOAS, REVOLSL, MEHOINUSA646N, MEHOINUSA672N, MSPUS and TDSP, at [fred.stlouisfed.org](https://fred.stlouisfed.org).
