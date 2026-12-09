"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { safeNext } from "@/lib/landing";
import { clientIp, limited } from "@/lib/rate-limit";

// Compared against when the email has no account, so a miss takes as long as a wrong password
// (no timing signal for which emails are registered).
const DUMMY_HASH = bcrypt.hashSync("no-account-placeholder", 12);

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function signup(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const name = str(formData, "name") || null;
  if (limited(`signup:${await clientIp()}`, 10, 60 * 60 * 1000)) redirect(`/signup?error=Too+many+sign-ups.+Try+again+later&next=${next}`);
  if (!/^\S+@\S+\.\S+$/.test(email)) redirect(`/signup?error=Enter+a+valid+email&next=${next}`);
  if (password.length < 8) redirect(`/signup?error=Password+must+be+at+least+8+characters&next=${next}`);
  if (await db.user.findUnique({ where: { email } })) redirect(`/signup?error=That+email+already+has+an+account&next=${next}`);
  const user = await db.user.create({ data: { email, name, passwordHash: await bcrypt.hash(password, 12) } });
  await createSession(user.id);
  redirect(next);
}

export async function login(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  // 5 tries per email per 15 minutes, 30 per IP: stops password guessing without locking you out for long.
  const ip = await clientIp();
  if (limited(`login:${email}`, 5, 15 * 60 * 1000) || limited(`login-ip:${ip}`, 30, 15 * 60 * 1000)) {
    redirect(`/login?error=Too+many+attempts.+Wait+15+minutes+and+try+again&next=${next}`);
  }
  const user = await db.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) redirect(`/login?error=Incorrect+email+or+password&next=${next}`);
  await createSession(user.id);
  redirect(next);
}

export async function logout() {
  await destroySession();
  redirect("/");
}
