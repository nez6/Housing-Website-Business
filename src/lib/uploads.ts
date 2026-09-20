import { mkdir, readFile, unlink } from "fs/promises";
import path from "path";
import { db } from "./db";

// Receipts are stored in the database (ReceiptFile), so the app works on hosts with no persistent disk.
// Older receipts saved to local uploads/ are still readable: receiptPath is a filename instead of an id.
const LEGACY_DIR = path.join(process.cwd(), "uploads");
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"]);
// Hosts like Vercel cap request bodies at about 4.5 MB, so keep receipts under that.
export const MAX_BYTES = 4 * 1024 * 1024;

export async function saveReceipt(file: File) {
  if (!ALLOWED.has(file.type) || file.size === 0 || file.size > MAX_BYTES) return null;
  const row = await db.receiptFile.create({ data: { data: Buffer.from(await file.arrayBuffer()) } });
  return { path: row.id, name: file.name.slice(0, 120), type: file.type };
}

export async function readReceipt(id: string) {
  const row = await db.receiptFile.findUnique({ where: { id } });
  if (row) return Buffer.from(row.data);
  return readFile(path.join(LEGACY_DIR, path.basename(id))); // legacy local file
}

export async function deleteReceipt(id: string) {
  await db.receiptFile.deleteMany({ where: { id } });
  await unlink(path.join(LEGACY_DIR, path.basename(id))).catch(() => {});
}
