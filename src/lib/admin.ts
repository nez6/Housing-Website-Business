import { notFound } from "next/navigation";
import { requireUser } from "./auth";

// Admins are listed by email in ADMIN_EMAILS (comma separated). Nobody is an admin when it is empty.
const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? "").split(",").map(e => e.trim().toLowerCase()).filter(Boolean);

export const isAdmin = (user: { email: string } | null | undefined) =>
  !!user && adminEmails().includes(user.email.toLowerCase());

// Gate for admin pages and actions. Non-admins get a 404 so the area isn't advertised.
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}
