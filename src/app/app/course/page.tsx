import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { hasCourse } from "@/lib/entitlements";
import { ALL_LESSONS, COURSE, COURSE_DISCLAIMER, FIRST_RENTER_HELP } from "@/lib/course";
import { db } from "@/lib/db";
import { COURSE_PLAN } from "@/lib/products";
import { SubscribeButton } from "@/components/SubscribeButton";

export default async function CoursePage() {
  const user = await requireUser();
  if (!(await hasCourse(user.id))) return <CoursePitch />;

  const done = new Set((await db.courseProgress.findMany({ where: { userId: user.id } })).map(p => p.lessonSlug));
  const next = ALL_LESSONS.find(l => !done.has(l.slug));

  return (
    <div className="space-y-12">
      <div>
        <p className="label text-gold mb-2">The Course</p>
        <h1 className="font-serif text-4xl font-bold mb-2">Buy in 6 months. Get renters in 6 months.</h1>
        <p className="text-stone-500 max-w-2xl">Twelve monthly lessons. Each has teaching, a checklist and a worksheet, with links to the tool that does the work.</p>
        <div className="mt-6 flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-48 h-2 rounded-full bg-stone-200 overflow-hidden"><div className="h-full bg-gold" style={{ width: `${(done.size / ALL_LESSONS.length) * 100}%` }} /></div>
          <span className="text-sm text-stone-500">{done.size} of {ALL_LESSONS.length} complete</span>
          {next && <Link href={`/app/course/${next.slug}`} className="btn-gold">{done.size ? "Continue" : "Start"}: {next.title}</Link>}
        </div>
      </div>

      <Link href="/app/playbook" className="card p-6 flex items-center justify-between gap-4 flex-wrap bg-amber-50 border-amber-200">
        <div><p className="label text-gold mb-1">Renting right now?</p><p className="font-serif text-2xl font-bold">The Renter Playbook</p><p className="text-sm text-stone-600">House hack your rental to save your down payment, and use the decision matrix to choose where to live.</p></div>
        <span className="btn-gold">Open the playbook</span>
      </Link>

      <Link href="/app/templates" className="card p-6 flex items-center justify-between gap-4 flex-wrap">
        <div><p className="label text-gold mb-1">Paperwork</p><p className="font-serif text-2xl font-bold">Lease and roommate templates</p><p className="text-sm text-stone-600">Starting-point drafts for your lease, roommate agreement, move-in checklist and screening criteria.</p></div>
        <span className="btn">Open templates</span>
      </Link>

      {COURSE.map(part => (
        <section key={part.title} className="space-y-4">
          <div>
            <p className="label mb-1">{part.window}</p>
            <h2 className="font-serif text-3xl font-bold mb-1">{part.title}</h2>
            <p className="text-stone-500">{part.summary}</p>
          </div>
          {part.lessons.map(l => (
            <Link key={l.slug} href={`/app/course/${l.slug}`} className="card p-6 flex items-start gap-5 hover:border-stone-300 transition-colors">
              <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${done.has(l.slug) ? "bg-gold text-white" : "border-2 border-stone-200 text-stone-400"}`}>{done.has(l.slug) ? "✓" : l.month.replace("Month ", "")}</span>
              <span className="flex-1"><span className="block label mb-1">{l.month}</span><span className="block font-serif text-xl font-bold">{l.title}</span><span className="block text-sm text-stone-500 mt-1">Done when: {l.goal}</span></span>
            </Link>
          ))}
        </section>
      ))}

      <div className="card p-8 bg-amber-50 border-amber-200">
        <h2 className="font-serif text-2xl font-bold mb-2">{FIRST_RENTER_HELP.title}</h2>
        <p className="text-stone-700 leading-relaxed mb-3">{FIRST_RENTER_HELP.body}</p>
        <p className="text-xs text-stone-500">{FIRST_RENTER_HELP.fine}</p>
      </div>
      <p className="text-xs text-stone-400 max-w-3xl leading-relaxed">{COURSE_DISCLAIMER}</p>
    </div>
  );
}

// What non-members see: the outline (titles only) and how to join.
function CoursePitch() {
  return (
    <div className="space-y-10 max-w-3xl">
      <div>
        <p className="label text-gold mb-2">The Course</p>
        <h1 className="font-serif text-4xl font-bold mb-2">Buy in 6 months. Get renters in 6 months.</h1>
        <p className="text-stone-500">{COURSE_PLAN.tagline}</p>
      </div>
      {COURSE.map(part => (
        <div key={part.title}>
          <h2 className="font-serif text-2xl font-bold mb-3">{part.title} <span className="text-sm font-sans font-normal text-stone-400">{part.window}</span></h2>
          <ol className="space-y-2 text-sm text-stone-600">
            {part.lessons.map(l => <li key={l.month} className="flex gap-4"><span className="text-gold font-semibold w-16 shrink-0">{l.month}</span>{l.title}</li>)}
          </ol>
        </div>
      ))}
      <div className="card p-8">
        <p className="font-serif text-4xl font-bold mb-1">${COURSE_PLAN.price}<span className="text-lg font-sans font-normal text-stone-400"> / month</span></p>
        <p className="text-sm text-stone-500 mb-5">The course only. Cancel anytime. It doesn&apos;t include the five tools, the guided calls or first-renter help. Those come with the <Link href="/app/buy/lifetime" className="text-gold font-semibold">Founders Deal</Link>.</p>
        <SubscribeButton product="course">Start the course</SubscribeButton>
      </div>
      <p className="text-xs text-stone-400 leading-relaxed">{COURSE_DISCLAIMER}</p>
    </div>
  );
}
