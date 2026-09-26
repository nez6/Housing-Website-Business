import { db } from "./db";
import { activeProducts, devUnlockAll, hasCourse, hasRenter } from "./entitlements";
import { PATHS, type Need, type PathKey, type PathStep } from "./paths";

export type StepStatus = PathStep & { unlocked: boolean; done: boolean | null };

// Whether the member can open each step, and (where we can tell) whether they've done it.
export async function pathStatus(userId: string, pathKey: PathKey) {
  const [owned, course, renter, progress, profile, visionN, goalHomes, subleaseN, renterProfile, propertyN, homeTaskN] = await Promise.all([
    activeProducts(userId), hasCourse(userId), hasRenter(userId),
    db.courseProgress.findMany({ where: { userId }, select: { lessonSlug: true } }),
    db.budgetProfile.findUnique({ where: { userId }, select: { id: true } }),
    db.visionItem.count({ where: { userId } }),
    db.place.count({ where: { userId, price: { not: null } } }),
    db.sublease.count({ where: { userId } }),
    db.renterProfile.findUnique({ where: { userId }, select: { checks: true } }),
    db.property.count({ where: { userId } }),
    db.homeTask.count({ where: { userId } }),
  ]);
  const dev = devUnlockAll();
  const lessons = new Set(progress.map(p => p.lessonSlug));
  const has = (...slugs: string[]) => slugs.every(s => lessons.has(s));
  const can = (need: Need) =>
    dev || need === "free" ? true :
    need === "course" ? course :
    need === "renter" ? renter :
    need === "paperwork" ? course || renter :
    owned.has(need);
  const done: Record<string, boolean | null> = {
    r1: !!profile,
    r2: visionN > 0 || goalHomes > 0,
    r3: subleaseN > 0 || (renterProfile ? renterProfile.checks !== "[]" : false),
    r4: null,
    r5: has("month-1", "month-2", "month-3", "month-4", "month-5", "month-6"),
    o1: has("month-7"),
    o2: has("month-8", "month-9", "month-10"),
    o3: propertyN > 0,
    o4: homeTaskN > 0,
    o5: has("month-12"),
  };
  const steps: StepStatus[] = PATHS[pathKey].steps.map(s => ({ ...s, unlocked: can(s.need), done: done[s.key] ?? null }));
  const completed = steps.filter(s => s.done).length;
  const next = steps.find(s => s.unlocked && !s.done) ?? null;
  return { steps, completed, next };
}
