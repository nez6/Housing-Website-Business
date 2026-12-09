import { redirect } from "next/navigation";
import { db } from "./db";
import { requireUser } from "./auth";
import { COURSE_KEY, PRODUCT_KEYS, RENTER_KEY, type ProductKey } from "./products";

// past_due: a renewal failed and Stripe is retrying it. Access stays on during retries; Stripe cancels
// the subscription (status "canceled") if every retry fails, which removes access.
const ACTIVE = ["active", "trialing", "past_due"];

// Local-only paywall bypass. Ignored in production even if the variable is set by mistake.
export const devUnlockAll = () => process.env.DEV_UNLOCK_ALL === "true" && process.env.NODE_ENV !== "production";

// Any paid one-time purchase (lifetime or program) unlocks every tool.
async function ownsEverything(userId: string) {
  return !!(await db.purchase.findFirst({ where: { userId, status: "paid" } }));
}

export async function hasProgram(userId: string) {
  if (devUnlockAll()) return true;
  return !!(await db.purchase.findFirst({ where: { userId, offer: "program", status: "paid" } }));
}

// Renter to Homeowner: an active renter subscription, or any paid one-time purchase (Founders Deal / Program).
export async function hasRenter(userId: string) {
  if (devUnlockAll()) return true;
  if (await ownsEverything(userId)) return true;
  const sub = await db.subscription.findUnique({ where: { userId_product: { userId, product: RENTER_KEY } } });
  return !!sub && ACTIVE.includes(sub.status);
}

export async function hasAccess(userId: string, product: ProductKey) {
  if (devUnlockAll()) return true;
  if (await ownsEverything(userId)) return true;
  if (product === "budget" && (await hasRenter(userId))) return true; // the renter program includes the Budget Planner
  const sub = await db.subscription.findUnique({ where: { userId_product: { userId, product } } });
  return !!sub && ACTIVE.includes(sub.status);
}

export async function activeProducts(userId: string) {
  if (await ownsEverything(userId)) return new Set<string>(PRODUCT_KEYS);
  const subs = await db.subscription.findMany({ where: { userId } });
  const set = new Set(subs.filter(s => ACTIVE.includes(s.status)).map(s => s.product));
  if (set.has(RENTER_KEY)) set.add("budget"); // renter program includes the Budget Planner
  return set;
}

// Gate for pages and server actions. Sends non-subscribers back to the dashboard to subscribe.
export async function requireProduct(product: ProductKey) {
  const user = await requireUser();
  if (!(await hasAccess(user.id, product))) redirect(`/app?locked=${product}`);
  return user;
}

// The course is included with any paid one-time purchase, or with an active course subscription.
export async function hasCourse(userId: string) {
  if (devUnlockAll()) return true;
  if (await ownsEverything(userId)) return true;
  const sub = await db.subscription.findUnique({ where: { userId_product: { userId, product: COURSE_KEY } } });
  return !!sub && ACTIVE.includes(sub.status);
}

// The decision matrix lives in Get The House, and is also part of the course's Renter Playbook,
// so either Get The House or the course unlocks it.
export async function requireMatrixAccess() {
  const user = await requireUser();
  if (!(await hasAccess(user.id, "house")) && !(await hasCourse(user.id)) && !(await hasRenter(user.id))) redirect("/app?locked=house");
  return user;
}

// Gate for the renter program pages: non-members see the pitch on /app/renter.
export async function requireRenter() {
  const user = await requireUser();
  if (!(await hasRenter(user.id))) redirect("/app/renter");
  return user;
}

// Money hub (bank feeds, life P&L, 1040 estimate): included with the Budget Planner or the
// House Hacking Business, since it posts into both.
export async function hasMoney(userId: string) {
  return (await hasAccess(userId, "budget")) || (await hasAccess(userId, "business"));
}

export async function requireMoney() {
  const user = await requireUser();
  if (!(await hasMoney(user.id))) redirect("/app?locked=budget");
  return user;
}
