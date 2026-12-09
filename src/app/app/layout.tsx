import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { logout } from "../auth/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // A renewal failed and Stripe is retrying: ask them to update their card before access ends.
  const pastDue = await db.subscription.count({ where: { userId: user.id, status: { in: ["past_due", "unpaid"] } } });
  // Two paths and the course on top; the individual tools sit underneath.
  const links = [
    ["/app", "Dashboard"],
    ["/app/renter", "Path 1: Rent → Own"],
    ["/app/owner", "Path 2: Own → House Hack"],
    ["/app/course", "Course"],
    ["/app/money", "Money & taxes"],
    ...(isAdmin(user) ? [["/app/admin", "Admin"]] : []),
  ];
  const tools = [
    ["/app/budget", "Budget"],
    ["/app/markets", "Markets"],
    ["/app/house", "House"],
    ["/app/business", "Rental business"],
    ["/app/home", "Home"],
  ];
  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6 flex-wrap">
          <Link href="/" className="font-serif text-lg font-bold">The Future House Hackers</Link>
          <nav className="flex items-center gap-1 flex-wrap">
            {links.map(([href, label]) => <Link key={href} href={href} className="btn-ghost">{label}</Link>)}
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="text-xs text-stone-400">{user.name || user.email}</span>
            <form action={logout}><button className="btn-ghost">Log out</button></form>
          </div>
        </div>
        <div className="border-t border-stone-100"><nav className="max-w-6xl mx-auto px-6 py-1 flex items-center gap-1 flex-wrap"><span className="label mr-2">Tools</span>{tools.map(([href, label]) => <Link key={href} href={href} className="btn-ghost !py-1 text-xs">{label}</Link>)}</nav></div>
      </header>
      {pastDue > 0 && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-sm">
          <form action="/api/billing/portal" method="POST" className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-4 flex-wrap">
            <span>Your last payment didn&apos;t go through. We&apos;ll try again automatically, but please update your card so you don&apos;t lose access.</span>
            <button className="btn !py-1.5">Update payment method</button>
          </form>
        </div>
      )}
      <main className="max-w-6xl mx-auto px-6 py-10">{children}</main>
    </div>
  );
}
