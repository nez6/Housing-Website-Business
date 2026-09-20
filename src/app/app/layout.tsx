import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireUser } from "@/lib/auth";
import { logout } from "../auth/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Same order as the journey on the landing page.
  const links = [
    ["/app", "Dashboard"],
    ["/app/budget", "Budget"],
    ["/app/markets", "Markets"],
    ["/app/house", "House"],
    ["/app/business", "Rental business"],
    ["/app/home", "Home"],
    ["/app/renter", "Renter program"],
    ["/app/course", "Course"],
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
      </header>
      <main className="max-w-6xl mx-auto px-6 py-10">{children}</main>
    </div>
  );
}
