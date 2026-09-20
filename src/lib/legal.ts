// Draft legal pages. These are STARTING POINTS written without a lawyer: an attorney licensed in your state
// must review them before you take real payments. Items in [BRACKETS] and the business decisions below are yours to confirm.
export const BUSINESS = {
  name: "The Future House Hackers",
  owner: "Natalie Zachariah",
  email: process.env.SUPPORT_EMAIL || "[SUPPORT EMAIL]",
  state: "North Carolina", // governing law. Confirm with your attorney.
  updated: "September 19, 2026",
};

export type LegalDoc = { title: string; intro?: string; sections: { heading: string; body: string[] }[] };

export const TERMS: LegalDoc = {
  title: "Terms of Service",
  intro: `These terms are an agreement between you and ${BUSINESS.name} ("we", "us"). By creating an account or buying anything, you agree to them. Last updated ${BUSINESS.updated}.`,
  sections: [
    { heading: "1. What we provide", body: [
      "We provide software tools, educational content, a course, and, for some offers, group and one-on-one calls. The tools are Get The House, Home Manager, Budget Planner, Market Analytics and House Hacking Business.",
      "Everything we provide is for education and organization. It is not legal, tax, financial, investment, mortgage or real estate brokerage advice, and we are not your attorney, accountant, lender, agent or broker. Use licensed professionals for your purchase, your lease and your taxes.",
    ]},
    { heading: "2. No guarantees", body: [
      "Timelines such as \"buy in 6 months\" and \"get renters in 6 months\" are targets, not promises. Your results depend on your finances, your market, lenders, sellers, tenants and your own actions. We do not guarantee that you will buy a home, qualify for a loan, find or keep a renter, earn any income or save any amount.",
      "Figures shown in the tools, such as estimates, rankings, tax worksheets and planner results, are estimates based on the information you enter and public data (including FRED). They may be incomplete or out of date. Confirm them independently.",
    ]},
    { heading: "3. Accounts", body: [
      "You must be at least 18. Keep your password private. You are responsible for activity on your account and for the accuracy of the information you enter. One account is for one person and may not be shared or resold.",
    ]},
    { heading: "4. Payments and subscriptions", body: [
      "Payments are processed by Stripe. Monthly plans (each tool, and the course) renew automatically each month until you cancel. You can cancel any time from Manage billing in the app, and access continues until the end of the period you paid for.",
      "Prices may change for future billing periods with reasonable notice. One-time offers are charged once.",
    ]},
    { heading: "5. The Founders Deal", body: [
      "The Founders Deal is limited to 10 buyers and is sold for a one-time payment. It includes: access to all five tools; the course; ten (10) one-on-one calls of up to fifteen (15) minutes each, to be used while you buy a home and set up your house hack; help with your first renter; and access to group calls we hold.",
      "\"Lifetime\" means for as long as we operate the product and hold that service, not for your lifetime or ours. If we discontinue a tool or group calls, we will give you reasonable notice. [ATTORNEY: confirm the wording and any remedy if the service is discontinued.]",
      "One-on-one calls are booked through our scheduling link. Unused calls do not roll over after [24] months from purchase. [CONFIRM THE EXPIRY YOU WANT.] A call missed without [24] hours' notice may count as used.",
      "\"Help with your first renter\" means coaching: we review your listing, your rent price and your screening criteria and talk through applicants with you. We do not find, screen, select or place tenants, we are not a property manager or a licensed real estate broker, and we cannot guarantee a renter or a date. You alone make and are responsible for every leasing decision.",
    ]},
    { heading: "6. The House Hacker Program", body: [
      "The Program is sold for a one-time payment and includes what is described on its page, including the private community and guided support. [CONFIRM THE PROGRAM'S EXACT DELIVERABLES, SESSION COUNT AND LENGTH, AND WHAT HAPPENS IF THE COMMUNITY ENDS.]",
    ]},
    { heading: "7. Group calls and community conduct", body: [
      "Be respectful. We may remove anyone who harasses others, shares others' private information or breaks the law, without a refund. Do not record calls or share paid content without our permission. Do not share other members' financial details.",
    ]},
    { heading: "8. Your data", body: [
      "You own the information you enter. You give us permission to store and process it to run the service. See the Privacy Policy. Receipts and financial records you upload are private to your account.",
    ]},
    { heading: "9. Our content", body: [
      "The tools, course, worksheets and templates belong to us. You may use them for your own house hacking. You may not copy, resell, republish or share them with others. Templates such as leases and roommate agreements are starting points you must adapt to your state and have reviewed before use.",
    ]},
    { heading: "10. Disclaimers and limits of liability", body: [
      "The service is provided \"as is\" and \"as available\" without warranties of any kind, to the extent the law allows.",
      "To the extent the law allows, we are not liable for indirect, incidental, special or consequential damages, lost profits, or losses from your real estate, lending, leasing or tax decisions. Our total liability for any claim is limited to the amount you paid us in the 12 months before the claim. Some places do not allow these limits, so they may not apply to you. [ATTORNEY: confirm enforceability in your state.]",
    ]},
    { heading: "11. Ending your account", body: [
      "You may stop using the service at any time. We may suspend or end accounts that break these terms. Refunds are covered by the Refund Policy.",
    ]},
    { heading: "12. Disputes and governing law", body: [
      `These terms are governed by the laws of ${BUSINESS.state}, without regard to conflict of law rules. [ATTORNEY: decide on venue and whether to require arbitration.]`,
    ]},
    { heading: "13. Changes and contact", body: [
      "We may update these terms and will post the new date. Continuing to use the service means you accept the changes. Questions: " + BUSINESS.email + ".",
    ]},
  ],
};

export const REFUNDS: LegalDoc = {
  title: "Refund Policy",
  intro: `Last updated ${BUSINESS.updated}. [THESE ARE DRAFT DEFAULTS. CONFIRM EVERY TERM. THE POLICY MUST MATCH WHAT YOU ACTUALLY DO.]`,
  sections: [
    { heading: "Monthly plans (each tool and the course)", body: [
      "Cancel any time from Manage billing. Cancellation stops future charges. We do not refund the month already billed, except where the law requires it. If you are charged by mistake, contact us within 7 days and we will fix it.",
    ]},
    { heading: "Founders Deal and Program (one-time)", body: [
      "You may request a full refund within [14] days of purchase, if you have not booked or used any one-on-one call and have not completed more than [2] course lessons.",
      "After that, or once a call has been used, the purchase is not refundable, because we will have reserved our time and delivered part of the service. [CONFIRM: OR OFFER A PRORATED REFUND.]",
      "Because seats are limited, a refund returns the seat to the pool.",
    ]},
    { heading: "How to ask", body: [
      "Email " + BUSINESS.email + " from the address on your account with your request. Approved refunds go back to your original payment method through Stripe, typically within 5–10 business days. A full refund removes access to what it paid for.",
    ]},
    { heading: "Results", body: [
      "We do not offer refunds based on results, such as not buying a home or not finding a renter, because we do not guarantee outcomes. Please read the Terms of Service.",
    ]},
  ],
};

export const PRIVACY: LegalDoc = {
  title: "Privacy Policy",
  intro: `Last updated ${BUSINESS.updated}. This explains what we collect and why. [ATTORNEY: confirm compliance with the privacy laws that apply to you and your customers, such as state privacy laws.]`,
  sections: [
    { heading: "What we collect", body: [
      "Account details: your name, email and a hashed password.",
      "What you enter into the tools: budget entries, savings, tasks, properties, rent, expenses, receipts (images or PDFs), decision matrix scores and course progress. This can include sensitive financial information.",
      "Payment records: Stripe processes your card. We store which purchases and subscriptions you have, not your card number.",
      "Basic technical data such as cookies for signing you in.",
    ]},
    { heading: "How we use it", body: [
      "To run your account and the tools, unlock what you bought, provide support and calls, and improve the product. We do not sell your personal information.",
    ]},
    { heading: "Who we share it with", body: [
      "Service providers that help us run the product: Stripe (payments), our hosting and database providers, and Federal Reserve data services for public data. They may only use your data to provide services to us. We may disclose information if the law requires it.",
    ]},
    { heading: "Your choices", body: [
      "You can view and change what you entered in the tools. You can ask us to delete your account and data by emailing " + BUSINESS.email + ". We may keep records we are required to keep, such as payment records.",
    ]},
    { heading: "Security", body: [
      "We use reasonable measures, including encrypted connections and hashed passwords, and receipts are only available to your account. No system is perfectly secure, so use a strong, unique password.",
    ]},
    { heading: "Children", body: ["The service is for adults. We do not knowingly collect information from anyone under 18."] },
    { heading: "Contact", body: ["Questions: " + BUSINESS.email + "."] },
  ],
};
