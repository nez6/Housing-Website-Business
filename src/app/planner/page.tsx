import Link from "next/link";
import { getUser } from "@/lib/auth";
import { getSeries, latest } from "@/lib/fred";
import { DownPaymentPlanner } from "@/components/DownPaymentPlanner";
import { Footer, Nav } from "@/components/landing/Sections";

export const metadata = {
  title: "Free down payment planner | The Future House Hackers",
  description: "How long until you can afford your down payment? Free, no account needed.",
};

// What the weekly session covers. The planner above is free; the session is the guided add-on.
const SESSION_STEPS = [
  ["Set up a high-yield savings account", "We walk you through choosing one, opening it and automating your deposits, so your down payment earns interest instead of sitting idle."],
  ["Put in your salary the right way", "We turn your pay into a realistic monthly savings number, after taxes and the bills you can't skip."],
  ["Estimate your years to a down payment", "We run your real numbers together, with interest, and give you a target date you can trust."],
  ["Adjust every week", "A short weekly check-in keeps you on track and updates the plan when your pay, spending or the rate changes."],
];

export default async function PlannerPage() {
  const user = await getUser();
  const mortgage = await getSeries("MORTGAGE30US");
  const rate = Math.round((latest(mortgage)?.value ?? 7) * 100) / 100;
  const sessionUrl = process.env.SESSION_URL || `/signup?next=/app/budget`;

  return (
    <main>
      <Nav loggedIn={!!user} />
      <section className="max-w-5xl mx-auto px-6 pt-16 pb-8">
        <p className="label mb-2">Free tool · no account needed</p>
        <h1 className="font-serif text-4xl md:text-5xl font-bold mb-3">How long until you can buy?</h1>
        <p className="text-stone-500 max-w-2xl">Enter your price, savings and income to see your cash needed, your date, and whether your debt-to-income looks lender-friendly.</p>
      </section>
      <section className="max-w-5xl mx-auto px-6 pb-16">
        <DownPaymentPlanner rate={rate} />
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-20">
        <div className="card p-8 md:p-10">
          <p className="label mb-2">Add-on · Weekly savings session</p>
          <h2 className="font-serif text-3xl font-bold mb-3">Want us to build the plan with you?</h2>
          <p className="text-stone-500 max-w-2xl mb-8">The planner shows you the math. In a weekly session we set it up with you, step by step, so it actually happens.</p>
          <ol className="grid md:grid-cols-2 gap-5 mb-8">
            {SESSION_STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-4">
                <span className="text-gold font-serif text-2xl font-bold">{String(i + 1).padStart(2, "0")}</span>
                <div><p className="font-semibold mb-1">{title}</p><p className="text-sm text-stone-500">{body}</p></div>
              </li>
            ))}
          </ol>
          <Link href={sessionUrl} className="btn-gold">Reserve a weekly session</Link>
          <p className="text-xs text-stone-400 mt-4">Education and coaching, not financial advice. Estimates depend on your income, spending and the rate your account pays.</p>
        </div>
      </section>
      <Footer />
    </main>
  );
}
