import { db } from "./db";
import { sha } from "./crypto";
import { autoCategorize } from "./categorize";

// RFC 4180-ish CSV: quoted fields, "" escapes, commas/newlines inside quotes.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some(c => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some(c => c.trim())) rows.push(row);
  return rows;
}

// "$1,234.56", "(12.00)", "-12", "12.00 CR"
export function parseMoney(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const neg = /^\(.*\)$/.test(t) || /^-/.test(t) || /\bDR\b/i.test(t);
  const n = parseFloat(t.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return null;
  return neg ? -n : n;
}

// MM/DD/YYYY, M/D/YY, YYYY-MM-DD, YYYY/MM/DD
export function parseDate(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  }
  return null;
}

// First column named exactly one of names (in priority order), else the first that contains one.
function find(head: string[], ...names: string[]) {
  for (const n of names) { const i = head.indexOf(n); if (i >= 0) return i; }
  return head.findIndex(h => names.some(n => h.includes(n)));
}

export type Parsed = { date: string; amount: number; name: string };

// Works with Chase, BofA, Amex, Capital One, Wells, Apple Card, Mint/Monarch exports and most others.
// signFlip: true when the file shows charges as positive numbers (most credit card exports).
export function readStatement(text: string, signFlip: boolean): { rows: Parsed[]; skipped: number; error?: string } {
  const all = parseCsv(text);
  const headAt = all.findIndex(r => r.some(c => /date/i.test(c)));
  if (headAt < 0) return { rows: [], skipped: 0, error: "Couldn't find a header row with a Date column." };
  const head = all[headAt].map(h => h.trim().toLowerCase());
  const iDate = find(head, "transaction date", "posting date", "posted date", "date");
  const iDesc = find(head, "description", "payee", "merchant", "name", "memo", "details");
  const iAmt = head.findIndex(h => h.includes("amount") && !/debit|credit|withdraw|deposit/.test(h));
  const iDebit = find(head, "debit", "withdrawal", "money out");
  const iCredit = find(head, "credit", "deposit", "money in");
  if (iDate < 0 || iDesc < 0 || (iAmt < 0 && iDebit < 0 && iCredit < 0)) {
    return { rows: [], skipped: 0, error: "Need Date, Description and Amount (or Debit/Credit) columns." };
  }
  const rows: Parsed[] = [];
  let skipped = 0;
  for (const r of all.slice(headAt + 1)) {
    const date = parseDate(r[iDate] ?? "");
    const name = (r[iDesc] ?? "").replace(/\s+/g, " ").trim();
    let amount: number | null = null;
    if (iAmt >= 0 && (r[iAmt] ?? "").trim()) {
      amount = parseMoney(r[iAmt]);
      if (amount != null && signFlip) amount = -amount;
    } else {
      const d = iDebit >= 0 ? parseMoney(r[iDebit] ?? "") : null;
      const c = iCredit >= 0 ? parseMoney(r[iCredit] ?? "") : null;
      if (d != null || c != null) amount = Math.abs(c ?? 0) - Math.abs(d ?? 0);
    }
    if (!date || !name || amount == null || amount === 0) { skipped++; continue; }
    rows.push({ date, amount: Math.round(amount * 100) / 100, name });
  }
  return { rows, skipped };
}

// Import into a CSV "account". Re-uploading the same (or an overlapping) statement is safe:
// each row's id is a hash of date + amount + description + how many identical rows came before it.
export async function importCsv(userId: string, accountName: string, type: string, text: string, signFlip: boolean) {
  const parsed = readStatement(text, signFlip);
  if (parsed.error) return { imported: 0, duplicates: 0, skipped: 0, error: parsed.error };

  let conn = await db.bankConnection.findFirst({ where: { userId, provider: "csv", institution: accountName } });
  if (!conn) conn = await db.bankConnection.create({ data: { userId, provider: "csv", institution: accountName } });
  const account = await db.bankAccount.upsert({
    where: { connectionId_externalId: { connectionId: conn.id, externalId: "csv" } },
    create: { userId, connectionId: conn.id, externalId: "csv", name: accountName, type },
    update: { type },
  });

  const seen = new Map<string, number>();
  let imported = 0, duplicates = 0;
  for (const r of parsed.rows) {
    const base = `${r.date}|${r.amount.toFixed(2)}|${r.name.toLowerCase()}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    const externalId = sha(`${base}|${n}`);
    const exists = await db.bankTransaction.findUnique({ where: { accountId_externalId: { accountId: account.id, externalId } } });
    if (exists) { duplicates++; continue; }
    await db.bankTransaction.create({ data: { userId, accountId: account.id, externalId, date: r.date, amount: r.amount, name: r.name } });
    imported++;
  }
  await db.bankConnection.update({ where: { id: conn.id }, data: { lastSyncedAt: new Date() } });
  await autoCategorize(userId);
  return { imported, duplicates, skipped: parsed.skipped };
}
