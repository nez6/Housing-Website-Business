"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hasAccess, requireProduct } from "@/lib/entitlements";
import { LINK } from "@/lib/budget-builder";
import { ITEM_STATUSES, parseCategories } from "@/lib/home-catalog";
import { deleteReceipt, saveReceipt } from "@/lib/uploads";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const money = (f: FormData, k: string) => { const n = parseFloat(str(f, k)); return Number.isFinite(n) && n >= 0 ? n : null; };
const done = () => { revalidatePath("/app/home"); revalidatePath("/app/budget"); };

export async function addHomeTask(formData: FormData) {
  const user = await requireProduct("home");
  const title = str(formData, "title");
  if (!title) return;
  await db.homeTask.create({ data: { userId: user.id, title, area: str(formData, "area") || "General", frequency: str(formData, "frequency") || "weekly", cost: money(formData, "cost") } });
  done();
}

export async function toggleHomeTask(formData: FormData) {
  const user = await requireProduct("home");
  const id = str(formData, "id");
  const t = await db.homeTask.findFirst({ where: { id, userId: user.id } });
  if (t) await db.homeTask.update({ where: { id }, data: { done: !t.done } });
  done();
}

export async function deleteHomeTask(formData: FormData) {
  const user = await requireProduct("home");
  await db.homeTask.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

export async function addCatalogItem(formData: FormData): Promise<{ error?: string }> {
  const user = await requireProduct("home");
  const name = str(formData, "name");
  const type = str(formData, "type") === "want" ? "want" : "have";
  if (!name) return { error: "Give the item a name." };
  const file = formData.get("receipt");
  const receipt = file instanceof File && file.size > 0 ? await saveReceipt(file) : null;
  if (file instanceof File && file.size > 0 && !receipt) return { error: "Receipts must be a JPG, PNG, WebP, HEIC or PDF under 4 MB." };
  const purchasedOn = str(formData, "purchasedOn");
  await db.catalogItem.create({
    data: {
      userId: user.id, name, type, category: str(formData, "category") || "General", subcategory: str(formData, "subcategory") || null, price: money(formData, "price"),
      purchasedOn: /^\d{4}-\d{2}-\d{2}$/.test(purchasedOn) ? purchasedOn : null,
      receiptPath: receipt?.path, receiptName: receipt?.name, receiptType: receipt?.type,
    },
  });
  done();
  return {};
}

// Save the item detail sheet, including an optional new receipt (photo or PDF) or removing the old one.
export async function updateCatalogItem(formData: FormData): Promise<{ error?: string }> {
  const user = await requireProduct("home");
  const item = await db.catalogItem.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (!item) return { error: "Item not found." };

  const file = formData.get("receipt");
  let receipt: { receiptPath: string | null; receiptName: string | null; receiptType: string | null } | undefined;
  if (file instanceof File && file.size > 0) {
    const saved = await saveReceipt(file);
    if (!saved) return { error: "Receipts must be a JPG, PNG, WebP, HEIC or PDF under 4 MB." };
    receipt = { receiptPath: saved.path, receiptName: saved.name, receiptType: saved.type };
  } else if (str(formData, "removeReceipt") === "1") {
    receipt = { receiptPath: null, receiptName: null, receiptType: null };
  }
  if (receipt && item.receiptPath) await deleteReceipt(item.receiptPath);

  const status = str(formData, "status");
  const purchasedOn = str(formData, "purchasedOn");
  await db.catalogItem.update({
    where: { id: item.id },
    data: {
      name: str(formData, "name") || item.name,
      type: str(formData, "type") === "want" ? "want" : "have",
      subcategory: str(formData, "subcategory") || null,
      status: (ITEM_STATUSES as readonly string[]).includes(status) ? status : item.status,
      price: money(formData, "price"),
      purchasedOn: /^\d{4}-\d{2}-\d{2}$/.test(purchasedOn) ? purchasedOn : null,
      notes: str(formData, "notes") || null,
      ...receipt,
    },
  });
  done();
  return {};
}

export async function deleteCatalogItem(formData: FormData) {
  const user = await requireProduct("home");
  const item = await db.catalogItem.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (!item) return;
  await db.catalogItem.delete({ where: { id: item.id } });
  if (item.receiptPath) await deleteReceipt(item.receiptPath);
  done();
}

export async function addCatalogShelf(formData: FormData) {
  const user = await requireProduct("home");
  const category = str(formData, "category");
  const name = str(formData, "name").slice(0, 60);
  if (!category || !name) return;
  await db.catalogShelf.upsert({
    where: { userId_category_name: { userId: user.id, category, name } },
    create: { userId: user.id, category, name },
    update: {},
  });
  done();
}

// Log what a chore or repair cost as a Budget Planner expense, under the "Home upkeep" line.
export async function logTaskCost(formData: FormData) {
  const user = await requireProduct("home");
  if (!(await hasAccess(user.id, "budget"))) return;
  const t = await db.homeTask.findFirst({ where: { id: str(formData, "id"), userId: user.id } });
  if (!t?.cost) return;
  await db.budgetItem.create({ data: { userId: user.id, amount: t.cost, type: "expense", category: LINK.homeUpkeep, description: t.title, date: new Date().toISOString().slice(0, 10) } });
  done();
}

// "Bought it": log the price as a Budget Planner expense and move the item from wants to have.
export async function buyCatalogItem(formData: FormData) {
  const user = await requireProduct("home");
  if (!(await hasAccess(user.id, "budget"))) return;
  const i = await db.catalogItem.findFirst({ where: { id: str(formData, "id"), userId: user.id, type: "want" } });
  if (!i?.price) return;
  await db.$transaction([
    db.budgetItem.create({ data: { userId: user.id, amount: i.price, type: "expense", category: LINK.homeWants, description: i.name, date: new Date().toISOString().slice(0, 10) } }),
    db.catalogItem.update({ where: { id: i.id }, data: { type: "have", purchasedOn: i.purchasedOn ?? new Date().toISOString().slice(0, 10) } }),
  ]);
  done();
}

// --- House sections (rooms) ---

const roomName = (f: FormData) => str(f, "name").slice(0, 40);
const roomEmoji = (f: FormData) => str(f, "emoji").slice(0, 8) || "🏠";
const roomColor = (f: FormData) => (/^#[0-9a-f]{6}$/i.test(str(f, "color")) ? str(f, "color") : "#b8893a");

export async function addHomeRoom(formData: FormData) {
  const user = await requireProduct("home");
  const name = roomName(formData);
  if (!name) return;
  const last = await db.homeRoom.findFirst({ where: { userId: user.id }, orderBy: { sort: "desc" } });
  await db.homeRoom.create({ data: { userId: user.id, name, emoji: roomEmoji(formData), color: roomColor(formData), sort: (last?.sort ?? -1) + 1 } });
  done();
}

export async function updateHomeRoom(formData: FormData) {
  const user = await requireProduct("home");
  const name = roomName(formData);
  if (!name) return;
  await db.homeRoom.updateMany({ where: { id: str(formData, "id"), userId: user.id }, data: { name, emoji: roomEmoji(formData), color: roomColor(formData) } });
  done();
}

// Items are never deleted with a room: their categories just land in Storage.
export async function deleteHomeRoom(formData: FormData) {
  const user = await requireProduct("home");
  await db.homeRoom.deleteMany({ where: { id: str(formData, "id"), userId: user.id } });
  done();
}

// Put a category in a room, taking it out of whichever room had it before.
export async function addRoomCategory(formData: FormData) {
  const user = await requireProduct("home");
  const category = str(formData, "category").slice(0, 60);
  const rooms = await db.homeRoom.findMany({ where: { userId: user.id } });
  const target = rooms.find(r => r.id === str(formData, "roomId"));
  if (!category || !target) return;
  await db.$transaction(rooms.map(r => {
    const cats = parseCategories(r.categories).filter(c => c.toLowerCase() !== category.toLowerCase());
    return db.homeRoom.update({ where: { id: r.id }, data: { categories: JSON.stringify(r.id === target.id ? [...cats, category] : cats) } });
  }));
  done();
}

export async function removeRoomCategory(formData: FormData) {
  const user = await requireProduct("home");
  const room = await db.homeRoom.findFirst({ where: { id: str(formData, "roomId"), userId: user.id } });
  if (!room) return;
  const category = str(formData, "category");
  await db.homeRoom.update({ where: { id: room.id }, data: { categories: JSON.stringify(parseCategories(room.categories).filter(c => c !== category)) } });
  done();
}
