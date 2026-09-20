import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasCourse, hasRenter } from "@/lib/entitlements";
import { TEMPLATES, TEMPLATES_DISCLAIMER } from "@/lib/templates";
import { CopyButton } from "@/components/CopyButton";

export default async function TemplatesPage() {
  const user = await requireUser();
  if (!(await hasCourse(user.id)) && !(await hasRenter(user.id))) redirect("/app/renter");

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <Link href="/app/course" className="text-xs text-stone-400 hover:text-ink">← Course</Link>
        <p className="label text-gold mt-3 mb-2">Paperwork</p>
        <h1 className="font-serif text-4xl font-bold mb-3">Lease and roommate templates</h1>
        <p className="text-sm bg-amber-50 text-amber-900 rounded-xl px-4 py-3 leading-relaxed">{TEMPLATES_DISCLAIMER}</p>
      </div>
      {TEMPLATES.map(t => (
        <details key={t.slug} className="card p-6">
          <summary className="cursor-pointer list-none">
            <span className="block font-serif text-2xl font-bold">{t.title}</span>
            <span className="block text-sm text-stone-500 mt-1">{t.for}</span>
          </summary>
          <div className="mt-5 space-y-4">
            <ul className="text-xs text-stone-600 space-y-1 list-disc pl-5">{t.notes.map(n => <li key={n}>{n}</li>)}</ul>
            <pre className="whitespace-pre-wrap text-xs leading-relaxed bg-stone-50 rounded-2xl p-5 border border-stone-200 font-mono">{t.body}</pre>
            <CopyButton text={t.body} />
          </div>
        </details>
      ))}
    </div>
  );
}
