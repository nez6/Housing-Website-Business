import Link from "next/link";
import { type LegalDoc } from "@/lib/legal";

export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <Link href="/" className="text-xs text-stone-400 hover:text-ink">← The Future House Hackers</Link>
      <h1 className="font-serif text-4xl font-bold mt-4 mb-4">{doc.title}</h1>
      {doc.intro && <p className="text-stone-600 leading-relaxed mb-10">{doc.intro}</p>}
      <div className="space-y-8">
        {doc.sections.map(s => (
          <section key={s.heading}>
            <h2 className="font-serif text-xl font-bold mb-2">{s.heading}</h2>
            <div className="space-y-3 text-stone-700 leading-relaxed text-sm">{s.body.map(p => <p key={p}>{p}</p>)}</div>
          </section>
        ))}
      </div>
      <nav className="flex gap-5 text-xs text-stone-400 mt-14 pt-6 border-t border-stone-200">
        <Link href="/terms" className="hover:text-ink">Terms</Link>
        <Link href="/refunds" className="hover:text-ink">Refund policy</Link>
        <Link href="/privacy" className="hover:text-ink">Privacy</Link>
      </nav>
    </main>
  );
}
