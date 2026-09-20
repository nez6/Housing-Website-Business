// The nine dimensions of wellness, with the kinds of budget categories each one usually shows up in.
export const DIMENSIONS = [
  { key: "physical", label: "Physical", prompt: "Health, fitness, sleep, food", categories: ["Groceries", "Gym / fitness", "Health care"] },
  { key: "emotional", label: "Emotional", prompt: "Managing stress, feeling stable and calm", categories: ["Therapy / counseling", "Self-care"] },
  { key: "intellectual", label: "Intellectual", prompt: "Learning, curiosity, skills", categories: ["Courses / books", "Subscriptions"] },
  { key: "spiritual", label: "Spiritual", prompt: "Purpose, meaning, values", categories: ["Giving / donations", "Retreats"] },
  { key: "social", label: "Social", prompt: "Relationships, community, belonging", categories: ["Dining out", "Gifts", "Social events"] },
  { key: "environmental", label: "Environmental", prompt: "A home and surroundings that support you", categories: ["Rent / housing", "Home upkeep", "Utilities"] },
  { key: "occupational", label: "Occupational", prompt: "Meaningful work, career growth", categories: ["Work expenses", "Professional development"] },
  { key: "financial", label: "Financial", prompt: "Security, savings, freedom from money stress", categories: ["Savings", "Debt payments", "Investing"] },
  { key: "cultural", label: "Cultural", prompt: "Identity, traditions, creativity, community", categories: ["Travel", "Arts / hobbies", "Family"] },
] as const;

export type DimensionKey = (typeof DIMENSIONS)[number]["key"];
export type Goals = { primary: DimensionKey[]; notes: Partial<Record<DimensionKey, string>> };

export function parseGoals(json: string | null | undefined): Goals {
  try {
    const g = JSON.parse(json || "{}");
    const valid = new Set<string>(DIMENSIONS.map(d => d.key));
    return {
      primary: Array.isArray(g.primary) ? g.primary.filter((k: string) => valid.has(k)) : [],
      notes: g.notes && typeof g.notes === "object" ? g.notes : {},
    };
  } catch {
    return { primary: [], notes: {} };
  }
}
