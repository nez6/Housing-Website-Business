// A short, made-up picture of daily life in a goal home, built from what the user typed in
// (bedrooms, baths, key features) and the home's real season weather. Templated, not AI-written:
// this app has no AI integration, and a deterministic story is honest about being illustrative.
import type { SeasonRow } from "./weather";

export type StoryInput = { name: string; city?: string | null; stateName?: string | null; bedrooms?: number | null; baths?: number | null; features: string[]; weather?: SeasonRow[] | null };

// A stable "random" pick per home, so the same home always reads the same way, but different
// homes (different ids) get different phrasing. Not cryptographic; just variety.
function pick<T>(seed: string, arr: T[]): T {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return arr[h % arr.length];
}

const MORNING = ["coffee on the porch", "a slow breakfast before the day starts", "getting the kids out the door", "a quiet walk before anyone else is up"];
const EVENING = ["dinner with the people who matter to you", "unwinding after a long day", "a movie night that doesn't need a coat", "catching up with a roommate over the kitchen island"];
const FEATURE_LINE: Record<string, string> = {
  yard: "and the yard is where weekends actually happen",
  backyard: "and the backyard is where weekends actually happen",
  garage: "with the garage finally solving where everything goes",
  "home office": "with a real door to close when the workday starts",
  office: "with a real door to close when the workday starts",
  fireplace: "with the fireplace doing most of the work on a cold night",
  "walk-in closet": "with a closet that finally fits everything",
  basement: "with a basement that becomes whatever the year calls for",
  patio: "with the patio pulling double duty as a second living room",
  deck: "with the deck pulling double duty as a second living room",
  "open floor plan": "in a layout that keeps everyone in the same room without trying to",
  "extra bedroom": "with a spare room ready for a roommate, an office, or family visiting",
};

export function buildStory(input: StoryInput): string[] {
  const place = [input.city, input.stateName].filter(Boolean).join(", ");
  const seed = input.name + place;
  const paras: string[] = [];

  const roomLine = input.bedrooms
    ? `${input.bedrooms} bedroom${input.bedrooms === 1 ? "" : "s"}${input.baths ? ` and ${input.baths} bath${input.baths === 1 ? "" : "s"}` : ""}`
    : null;
  paras.push(`Picture ${input.name}${place ? ` in ${place}` : ""}. ${roomLine ? `With ${roomLine}, there's ` : "There's "}room for the life you're actually building, not just the one you can afford right now.`);

  const featureLines = input.features.map(f => FEATURE_LINE[f.toLowerCase().trim()]).filter((x): x is string => !!x);
  if (featureLines.length > 0) {
    paras.push(`Mornings start with ${pick(seed + "1", MORNING)}, ${featureLines[0]}. Evenings look like ${pick(seed + "2", EVENING)}${featureLines[1] ? `, ${featureLines[1]}` : ""}.`);
  } else {
    paras.push(`Mornings start with ${pick(seed + "1", MORNING)}. Evenings look like ${pick(seed + "2", EVENING)}.`);
  }

  if (input.weather && input.weather.length === 4) {
    const [winter, , summer] = input.weather;
    paras.push(`By winter, expect highs around ${winter.avgHigh}°F, so the ${input.features.some(f => /fireplace/i.test(f)) ? "fireplace" : "heat"} gets real use. Come summer, days climb toward ${summer.avgHigh}°F, and ${input.features.some(f => /(yard|backyard|patio|deck)/i.test(f)) ? "the outdoor space" : "the neighborhood"} is where you'll actually want to be.`);
  }

  return paras;
}

export const STORY_DISCLAIMER = "An illustrative picture built from what you entered and this location's real weather history, not a promise, a forecast or a valuation of this specific property.";
