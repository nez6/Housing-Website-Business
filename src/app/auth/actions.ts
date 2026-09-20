"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { safeNext } from "@/lib/landing";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function signup(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const name = str(formData, "name") || null;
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
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) redirect(`/login?error=Incorrect+email+or+password&next=${next}`);
  await createSession(user.id);
  redirect(next);
}

export async function logout() {
  await destroySession();
  redirect("/");
}
