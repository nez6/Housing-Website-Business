import Link from "next/link";
import { signup } from "../auth/actions";
import { safeNext } from "@/lib/landing";

export default async function Signup({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const dest = safeNext(next);
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form action={signup} className="card p-10 w-full max-w-md space-y-5">
        <input type="hidden" name="next" value={dest} />
        <h1 className="font-serif text-3xl font-bold">Create your account</h1>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <input name="name" placeholder="Name" className="field" />
        <input name="email" type="email" required placeholder="Email" className="field" />
        <input name="password" type="password" required minLength={8} placeholder="Password (8+ characters)" className="field" />
        <button className="btn w-full">Create account</button>
        <p className="text-[11px] text-stone-400 text-center">By creating an account you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
        <p className="text-sm text-stone-500 text-center">Already have one? <Link href={`/login?next=${dest}`} className="text-gold font-semibold">Log in</Link></p>
      </form>
    </main>
  );
}
