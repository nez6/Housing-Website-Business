import { db } from "./db";
import { ROOMS, parseCategories } from "./home-catalog";

// Give a user the default rooms the first time their catalog loads. After that the layout is theirs,
// so removing every room leaves them with none instead of bringing the defaults back.
// Server-only on purpose: it takes a userId, so it must never be a server action.
async function ensureHomeRooms(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { homeRoomsReady: true } });
  if (user?.homeRoomsReady) return;
  await db.$transaction([
    db.homeRoom.createMany({ data: ROOMS.map((r, i) => ({ userId, name: r.name, emoji: r.emoji, color: r.color, categories: JSON.stringify(r.categories), sort: i })) }),
    db.user.update({ where: { id: userId }, data: { homeRoomsReady: true } }),
  ]);
}

export async function getHomeRooms(userId: string) {
  await ensureHomeRooms(userId);
  const rooms = await db.homeRoom.findMany({ where: { userId }, orderBy: [{ sort: "asc" }, { id: "asc" }] });
  return rooms.map(r => ({ id: r.id, name: r.name, emoji: r.emoji, color: r.color, categories: parseCategories(r.categories) }));
}
