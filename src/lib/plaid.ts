import { db } from "./db";
import { decrypt, encrypt } from "./crypto";
import { autoCategorize, unpost } from "./categorize";

// Plaid over plain fetch (no SDK). Docs: https://plaid.com/docs/api/
// PLAID_ENV is "sandbox" (fake banks, user_good / pass_good) or "production" (your real accounts;
// Plaid's free Limited Production tier covers a handful of personal connections).
const BASE: Record<string, string> = { sandbox: "https://sandbox.plaid.com", production: "https://production.plaid.com" };

export const plaidConfigured = () => !!(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET);
export const plaidEnv = () => (process.env.PLAID_ENV === "production" ? "production" : "sandbox");

export class PlaidError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

async function plaid<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!plaidConfigured()) throw new PlaidError("NOT_CONFIGURED", "Set PLAID_CLIENT_ID and PLAID_SECRET in .env");
  const res = await fetch(BASE[plaidEnv()] + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: process.env.PLAID_CLIENT_ID, secret: process.env.PLAID_SECRET, ...body }),
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) throw new PlaidError(json.error_code ?? "PLAID_ERROR", json.error_message ?? `Plaid ${path} failed`);
  return json as T;
}

export async function createLinkToken(userId: string) {
  const r = await plaid<{ link_token: string }>("/link/token/create", {
    user: { client_user_id: userId },
    client_name: "The Future House Hackers",
    products: ["transactions"],
    transactions: { days_requested: 730 },
    country_codes: ["US"],
    language: "en",
  });
  return r.link_token;
}

type PlaidAccount = { account_id: string; name: string; official_name?: string | null; mask?: string | null; type: string; subtype?: string | null; balances: { current: number | null; available: number | null } };
type PlaidTxn = { transaction_id: string; account_id: string; date: string; amount: number; name: string; merchant_name?: string | null; pending: boolean; personal_finance_category?: { primary: string; detailed: string } | null };

export async function exchangePublicToken(userId: string, publicToken: string, institution: string) {
  const r = await plaid<{ access_token: string; item_id: string }>("/item/public_token/exchange", { public_token: publicToken });
  const conn = await db.bankConnection.upsert({
    where: { itemId: r.item_id },
    create: { userId, provider: "plaid", institution: institution || "Bank", itemId: r.item_id, accessToken: encrypt(r.access_token) },
    update: { accessToken: encrypt(r.access_token), status: "ok", error: null },
  });
  await syncConnection(conn.id);
  return conn.id;
}

async function upsertAccounts(conn: { id: string; userId: string }, accounts: PlaidAccount[]) {
  for (const a of accounts) {
    const data = {
      name: a.official_name || a.name, mask: a.mask ?? null, type: a.type, subtype: a.subtype ?? null,
      currentBalance: a.balances.current, availableBalance: a.balances.available,
    };
    await db.bankAccount.upsert({
      where: { connectionId_externalId: { connectionId: conn.id, externalId: a.account_id } },
      create: { ...data, userId: conn.userId, connectionId: conn.id, externalId: a.account_id },
      update: data,
    });
  }
}

// Pull everything new since the saved cursor. Pending transactions are skipped: when one posts,
// Plaid sends it again as a new posted transaction, so nothing is lost and nothing double counts.
export async function syncConnection(connectionId: string) {
  const conn = await db.bankConnection.findUnique({ where: { id: connectionId } });
  if (!conn || conn.provider !== "plaid" || !conn.accessToken) return { added: 0 };
  const access_token = decrypt(conn.accessToken);
  let cursor = conn.cursor ?? undefined, added = 0;
  try {
    const acc = await plaid<{ accounts: PlaidAccount[] }>("/accounts/get", { access_token });
    await upsertAccounts(conn, acc.accounts);
    const accounts = await db.bankAccount.findMany({ where: { connectionId: conn.id } });
    const byExt = new Map(accounts.map(a => [a.externalId, a.id]));

    for (let page = 0; page < 50; page++) {
      const r = await plaid<{ added: PlaidTxn[]; modified: PlaidTxn[]; removed: { transaction_id: string }[]; next_cursor: string; has_more: boolean }>(
        "/transactions/sync", { access_token, cursor, count: 500 },
      );
      for (const t of [...r.added, ...r.modified]) {
        const accountId = byExt.get(t.account_id);
        if (!accountId || t.pending) continue;
        const data = { date: t.date, amount: -t.amount, name: t.name, merchant: t.merchant_name ?? null, plaidCategory: t.personal_finance_category?.detailed ?? null };
        await db.bankTransaction.upsert({
          where: { accountId_externalId: { accountId, externalId: t.transaction_id } },
          create: { ...data, userId: conn.userId, accountId, externalId: t.transaction_id },
          update: data,
        });
      }
      added += r.added.filter(t => !t.pending && byExt.has(t.account_id)).length;
      if (r.removed.length) {
        const gone = await db.bankTransaction.findMany({ where: { userId: conn.userId, externalId: { in: r.removed.map(x => x.transaction_id) } }, select: { id: true } });
        for (const g of gone) await unpost(g.id);
        await db.bankTransaction.deleteMany({ where: { id: { in: gone.map(g => g.id) } } });
      }
      cursor = r.next_cursor;
      await db.bankConnection.update({ where: { id: conn.id }, data: { cursor } });
      if (!r.has_more) break;
    }
    await db.bankConnection.update({ where: { id: conn.id }, data: { status: "ok", error: null, lastSyncedAt: new Date() } });
  } catch (e) {
    const code = e instanceof PlaidError ? e.code : "ERROR";
    await db.bankConnection.update({
      where: { id: conn.id },
      data: { status: code === "ITEM_LOGIN_REQUIRED" ? "login_required" : "error", error: e instanceof Error ? e.message : String(e) },
    });
  }
  await autoCategorize(conn.userId);
  return { added };
}

export async function removeConnection(userId: string, connectionId: string) {
  const conn = await db.bankConnection.findFirst({ where: { id: connectionId, userId } });
  if (!conn) return;
  if (conn.provider === "plaid" && conn.accessToken) {
    try { await plaid("/item/remove", { access_token: decrypt(conn.accessToken) }); } catch { /* already gone at Plaid */ }
  }
  const txns = await db.bankTransaction.findMany({ where: { account: { connectionId: conn.id } }, select: { id: true } });
  for (const t of txns) await unpost(t.id);
  await db.bankConnection.delete({ where: { id: conn.id } });
}
