import { db } from "./db";
import { FOUNDERS_SEATS } from "./offers";

// Founders Deal seats are real: every paid, non-refunded "lifetime" purchase takes one.
// A full refund frees the seat again (the webhook sets status to "refunded").
export async function foundersSeatsLeft() {
  const taken = await db.purchase.count({ where: { offer: "lifetime", status: "paid" } });
  return Math.max(FOUNDERS_SEATS - taken, 0);
}
