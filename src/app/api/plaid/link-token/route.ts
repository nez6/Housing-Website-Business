import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { hasMoney } from "@/lib/entitlements";
import { createLinkToken, PlaidError, plaidConfigured } from "@/lib/plaid";
import { sameOrigin } from "@/lib/request-guard";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const user = await getUser();
  if (!user || !(await hasMoney(user.id))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!plaidConfigured()) return NextResponse.json({ error: "Plaid isn't set up yet: add PLAID_CLIENT_ID and PLAID_SECRET to .env, then restart." }, { status: 400 });
  try {
    return NextResponse.json({ link_token: await createLinkToken(user.id) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof PlaidError ? e.message : "Couldn't start Plaid Link" }, { status: 502 });
  }
}
