import { getUser } from "@/lib/auth";
import { getSeries, latest } from "@/lib/fred";
import { STATES } from "@/lib/markets";
import { stateIncomeLimits, type StateIncomeLimits } from "@/lib/hud";
import { FreeValueTest, type StateIncome } from "@/components/FreeValueTest";
import { Footer, Nav } from "@/components/landing/Sections";

export const metadata = {
  title: "Free value test | The Future House Hackers",
  description: "Score what you're looking for, see where your mortgage rate likely lands, and find government programs that could help. Free, no account needed.",
};

export default async function FreeTestPage() {
  const user = await getUser();
  const mortgage = await getSeries("MORTGAGE30US");
  const rate = Math.round((latest(mortgage)?.value ?? 7) * 100) / 100;

  // HUD income data is optional (needs HUD_API_KEY). Pre-fetch a handful of large states so the
  // dropdown has something on first load; others fetch is skipped rather than firing 50 requests.
  const preload = ["CA", "TX", "FL", "NY", "NC", "PA", "GA", "OH"];
  const fetched = await Promise.all(preload.map(async c => [c, await stateIncomeLimits(c)] as [string, StateIncomeLimits | null]));
  const income: Record<string, StateIncome> = Object.fromEntries(
    fetched.map(([code, v]) => [code, v ? { stateAbbr: code, stateName: STATES.find(([c]) => c === code)?.[1] ?? code, medianFamilyIncome: v.medianFamilyIncome } : null])
  );

  return (
    <main>
      <Nav loggedIn={!!user} />
      <section className="max-w-5xl mx-auto px-6 pt-16 pb-8">
        <p className="label mb-2">Free · Step 1 of both paths · no account needed</p>
        <h1 className="font-serif text-4xl md:text-5xl font-bold mb-3">The free value test</h1>
        <p className="text-stone-500 max-w-2xl">Score what you&apos;re looking for, see where a bank would likely put your mortgage rate today, and find the government programs that could help. Three minutes, nothing saved.</p>
      </section>
      <section className="max-w-5xl mx-auto px-6 pb-20">
        <FreeValueTest rate={rate} states={STATES} income={income} />
      </section>
      <Footer />
    </main>
  );
}
