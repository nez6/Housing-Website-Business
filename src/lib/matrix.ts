// Decision matrix math. Each score is 0-10, each criterion has an importance weight.
// Total = sum(weight * score) / sum(weight * 10), shown as 0-100.
export const DEFAULT_CRITERIA: [string, number][] = [
  ["Total monthly cost", 9],
  ["Commute / distance to what matters", 7],
  ["Safety of the area", 8],
  ["Layout and privacy for roommates or a rented unit", 8],
  ["Natural light and condition", 5],
  ["Walkability, groceries and transit", 5],
  ["Outdoor space or parking", 4],
  ["Feels like home", 6],
];

export function weightedScore(criteria: { id: string; weight: number }[], scores: Map<string, number>) {
  const max = criteria.reduce((a, c) => a + c.weight * 10, 0);
  if (max === 0) return 0;
  return (criteria.reduce((a, c) => a + c.weight * (scores.get(c.id) ?? 0), 0) / max) * 100;
}
