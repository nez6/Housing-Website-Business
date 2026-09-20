import Link from "next/link";
import { login } from "../auth/actions";
import { safeNext } from "@/lib/landing";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const dest = safeNext(next);
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form action={login} className="card p-10 w-full max-w-md space-y-5">
        <input type="hidden" name="next" value={dest} />
        <h1 className="font-serif text-3xl font-bold">Welcome back</h1>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <input name="email" type="email" required placeholder="Email" className="field" />
        <input name="password" type="password" required placeholder="Password" className="field" />
        <button className="btn w-full">Log in</button>
        <p className="text-sm text-stone-500 text-center">New here? <Link href={`/signup?next=${dest}`} className="text-gold font-semibold">Create an account</Link></p>
      </form>
    </main>
  );
}
