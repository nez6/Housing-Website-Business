import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRenter } from "@/lib/entitlements";
import { estimateInsurance, INSURANCE_SOURCE_DATE, INSURANCE_SOURCE_URL } from "@/lib/insurance";
import { FBI_CDE_URL, stateCrime } from "@/lib/crime";
import { geocode, seasonalWeather } from "@/lib/weather";
import { STORY_DISCLAIMER, buildStory } from "@/lib/home-story";
import { STATES } from "@/lib/markets";
import { hudStateAssistanceUrl } from "@/lib/hud";

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const SEASON_ICON: Record<string, string> = { Winter: "❄", Spring: "🌱", Summer: "☀", Fall: "🍂" };

export default async function HomeProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRenter();
  const { id } = await params;
  const home = await db.place.findFirst({ where: { id, userId: user.id } });
  if (!home) notFound();

  const stateName = home.state ? STATES.find(([c]) => c === home.state)?.[1] : undefined;
  const features = (home.features ?? "").split(",").map(f => f.trim()).filter(Boolean);

  const [insurance, crime, point] = await Promise.all([
    home.state ? estimateInsurance(home.state, home.price) : null,
    home.state ? stateCrime(home.state) : null,
    home.city && home.state ? geocode(home.city, home.state) : null,
  ]);
  const weather = point ? await seasonalWeather(point) : null;
  const story = buildStory({ name: home.name, city: home.city, stateName, bedrooms: home.bedrooms, baths: home.baths, features, weather });

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Link href="/app/renter/homes" className="text-xs text-stone-400 hover:text-ink">← Goal homes</Link>
        <h1 className="font-serif text-4xl font-bold mt-2 mb-1">{home.name}</h1>
        <p className="text-stone-500">{[home.city, stateName].filter(Boolean).join(", ") || "No location set"}{home.price ? ` · ${money(home.price)}` : ""}</p>
      </div>

      <section className="card p-8">
        <p className="label text-gold mb-2">A little story</p>
        <div className="space-y-3 text-stone-700 leading-relaxed">{story.map((p, i) => <p key={i} className="font-serif text-lg">{p}</p>)}</div>
        <p className="text-xs text-stone-400 mt-4">{STORY_DISCLAIMER}</p>
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="card p-6">
          <p className="label text-gold mb-2">Homeowners insurance</p>
          {insurance ? (
            <>
              <p className="font-serif text-3xl font-bold">{money(insurance.annual)}<span className="text-sm font-sans font-normal text-stone-400">/yr est.</span></p>
              <p className="text-sm text-stone-500 mb-3">About {money(insurance.monthly)} a month. {stateName} averages {money(insurance.stateAverage)}/yr on a $300,000 home.</p>
            </>
          ) : <p className="text-sm text-stone-500 mb-3">Add a state to this home to see an insurance estimate.</p>}
          <p className="text-xs text-stone-400">Rough estimate only, scaled from the state average by this home&apos;s price. A real quote depends on the home&apos;s age, construction, roof and claims history. Source: <a href={INSURANCE_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline">Insurance.com / Quadrant Information Services</a>, {INSURANCE_SOURCE_DATE}.</p>
        </section>

        <section className="card p-6">
          <p className="label text-gold mb-2">Crime (state level)</p>
          {crime ? (
            <>
              <p className="text-sm text-stone-700">Violent crime: <b>{crime.violentPer100k.toFixed(0)}</b> per 100,000 people</p>
              <p className="text-sm text-stone-700 mb-3">Property crime: <b>{crime.propertyPer100k.toFixed(0)}</b> per 100,000 people</p>
              <p className="text-xs text-stone-400">FBI data, {crime.year}. State-level only: crime varies a lot within a state, so check the specific neighborhood too.</p>
            </>
          ) : (
            <>
              <p className="text-sm text-stone-500 mb-3">Live crime data isn&apos;t connected yet.</p>
              <a href={FBI_CDE_URL} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-gold">Check the FBI's Crime Data Explorer ↗</a>
            </>
          )}
        </section>
      </div>

      <section className="card p-8">
        <p className="label text-gold mb-2">What to expect, season by season</p>
        {weather ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {weather.map(s => (
              <div key={s.season} className="rounded-2xl bg-stone-50 p-5 text-center">
                <p className="text-2xl mb-1">{SEASON_ICON[s.season]}</p>
                <p className="font-serif text-lg font-bold">{s.season}</p>
                <p className="text-sm text-stone-600">{s.avgLow}°–{s.avgHigh}°F</p>
                <p className="text-xs text-stone-400">{s.avgPrecipIn}&quot; precip.</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-500">Add a city and state to this home to see its seasonal weather.</p>
        )}
        <p className="text-xs text-stone-400 mt-4">Average daily high/low and precipitation over the last 3 years, from Open-Meteo&apos;s historical weather record. Any single year can differ.</p>
      </section>

      {home.state && (
        <p className="text-xs text-stone-400">Looking into down payment help in {stateName}? <a href={hudStateAssistanceUrl(stateName ?? "")} target="_blank" rel="noopener noreferrer" className="underline">See {stateName}&apos;s programs on HUD.gov ↗</a></p>
      )}
    </div>
  );
}
