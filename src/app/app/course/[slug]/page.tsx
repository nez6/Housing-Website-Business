import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasCourse } from "@/lib/entitlements";
import { ALL_LESSONS, COURSE_DISCLAIMER } from "@/lib/course";
import { PRODUCTS } from "@/lib/products";
import { toggleLesson } from "../actions";

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  if (!(await hasCourse(user.id))) redirect("/app/course");
  const i = ALL_LESSONS.findIndex(l => l.slug === slug);
  if (i < 0) notFound();
  const lesson = ALL_LESSONS[i], prev = ALL_LESSONS[i - 1], next = ALL_LESSONS[i + 1];
  const done = !!(await db.courseProgress.findUnique({ where: { userId_lessonSlug: { userId: user.id, lessonSlug: slug } } }));

  return (
    <article className="max-w-3xl mx-auto space-y-8">
      <Link href="/app/course" className="text-xs text-stone-400 hover:text-ink">← Course</Link>
      <header>
        <p className="label text-gold mb-2">{lesson.month} of 12</p>
        <h1 className="font-serif text-4xl font-bold mb-3">{lesson.title}</h1>
        <p className="text-lg text-stone-600 leading-relaxed">{lesson.intro}</p>
        <p className="text-sm bg-stone-50 rounded-xl px-4 py-3 mt-5 text-stone-600"><strong>Done when:</strong> {lesson.goal}</p>
      </header>

      {lesson.sections.map(s => (
        <section key={s.heading}>
          <h2 className="font-serif text-2xl font-bold mb-2">{s.heading}</h2>
          <p className="text-stone-700 leading-relaxed">{s.text}</p>
        </section>
      ))}

      <section className="card p-8">
        <h2 className="font-serif text-2xl font-bold mb-3">This month&apos;s checklist</h2>
        <ul className="space-y-2 text-sm text-stone-700 leading-relaxed">
          {lesson.steps.map(s => <li key={s} className="flex gap-3"><span className="text-gold">✓</span><span>{s}</span></li>)}
        </ul>
        {lesson.watchOut && <p className="text-xs bg-amber-50 text-amber-900 rounded-xl px-4 py-3 mt-5"><strong>Watch out:</strong> {lesson.watchOut}</p>}
      </section>

      <section className="card p-8">
        <h2 className="font-serif text-2xl font-bold mb-1">Your worksheet</h2>
        <p className="text-sm text-stone-500 mb-4">Write your answers in your own notes, and bring them to your next guided call.</p>
        <ol className="space-y-3 list-decimal pl-5 text-stone-700">
          {lesson.worksheet.map(w => <li key={w}>{w}</li>)}
        </ol>
      </section>

      {lesson.tools && (
        <div className="flex gap-2 flex-wrap items-center">
          <span className="label mr-2">Tools for this lesson</span>
          {lesson.tools.map(t => <Link key={t} href={PRODUCTS[t].path} className="btn-ghost !border !border-stone-200 !py-1.5 text-xs">{PRODUCTS[t].name} →</Link>)}
        </div>
      )}

      <form action={toggleLesson} className="flex items-center gap-4 flex-wrap">
        <input type="hidden" name="slug" value={slug} />
        <button className={done ? "btn-ghost !border !border-stone-300" : "btn-gold"}>{done ? "✓ Completed (undo)" : "Mark lesson complete"}</button>
      </form>

      <nav className="flex justify-between gap-4 pt-4 border-t border-stone-200 text-sm">
        {prev ? <Link href={`/app/course/${prev.slug}`} className="text-stone-500 hover:text-ink">← {prev.title}</Link> : <span />}
        {next ? <Link href={`/app/course/${next.slug}`} className="font-semibold">{next.title} →</Link> : <span />}
      </nav>
      <p className="text-xs text-stone-400 leading-relaxed">{COURSE_DISCLAIMER}</p>
    </article>
  );
}
