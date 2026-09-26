import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PathHub } from "@/components/PathHub";

export default async function OwnerHub() {
  const user = await requireUser();
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <p className="label text-gold mb-2">Path 2</p>
        <h1 className="font-serif text-4xl font-bold mb-2">Homeowner to House Hacker</h1>
        <p className="text-stone-500 max-w-2xl">You have the home. These five steps get renters in, keep your numbers clean, and make the house pay you back.</p>
      </div>
      <PathHub userId={user.id} pathKey="owner" />
      <p className="text-sm text-stone-500">Don&apos;t own yet? Start with <Link href="/app/renter" className="text-gold font-semibold">Path 1: Renter to Homeowner</Link>.</p>
      <p className="text-xs text-stone-400 leading-relaxed">Education and organization tools. Not legal, tax, financial or real estate advice. Lease, tax and fair housing rules vary by state and city.</p>
    </div>
  );
}
