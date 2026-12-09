import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { hasMoney } from "@/lib/entitlements";
import { exchangePublicToken, PlaidError } from "@/lib/plaid";
import { sameOrigin } from "@/lib/request-guard";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const user = await getUser();
  if (!user || !(await hasMoney(user.id))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null) as { public_token?: unknown; institution?: unknown } | null;
  const token = typeof body?.public_token === "string" ? body.public_token : "";
  if (!/^public-(sandbox|production)-[\w-]{8,}$/.test(token)) return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  const institution = typeof body?.institution === "string" ? body.institution.slice(0, 80) : "Bank";
  try {
    await exchangePublicToken(user.id, token, institution);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof PlaidError ? e.message : "Couldn't link the account" }, { status: 502 });
  }
}
