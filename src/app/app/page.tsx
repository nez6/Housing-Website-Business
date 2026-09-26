import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { activeProducts, devUnlockAll, hasCourse, hasRenter } from "@/lib/entitlements";
import { COURSE_PLAN, PRODUCTS, RENTER_PLAN, isProduct, priceLabel } from "@/lib/products";
import { JOURNEY } from "@/lib/landing";
import { ALL_LESSONS } from "@/lib/course";
import { SubscribeButton } from "@/components/SubscribeButton";
import { db } from "@/lib/db";
import { OFFERS, offerPrice } from "@/lib/offers";
import { PATHS, isPathKey } from "@/lib/paths";
import { pathStatus } from "@/lib/path-status";
import { PathHub } from "@/components/PathHub";
import { chooseStartingPoint } from "./path-actions";

// The dashboard adapts to what the member bought:
//   Program  -> everything below, plus the Program area
//   Founders -> all tools, the course, and their calls and group calls
//   Course   -> the course, with the tools shown as add-ons
//   Tools    -> their tools first, with the rest offered as add-ons
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ locked?: string; subscribed?: string; purchased?: string }> }) {
  const user = await requireUser();
  const { locked, subscribed, purchased } = await searchParams;
  const unlockAll = devUnlockAll();
  const [owned, purchases, courseAccess, renterAccess, progress] = await Promise.all([
    activeProducts(user.id),
    db.purchase.findMany({ where: { userId: user.id, status: "paid" } }),
    hasCourse(user.id),
    hasRenter(user.id),
    db.courseProgress.findMany({ where: { userId: user.id }, select: { lessonSlug: true } }),
  ]);
  const hasLifetime = purchases.length > 0;
  const hasProgram = purchases.some(p => p.offer === "program");
  const hasFounders = purchases.some(p => p.offer === "lifetime");
  const has = (k: (typeof JOURNEY)[number]["key"]) => unlockAll || owned.has(k);
  const doneLessons = new Set(progress.map(p => p.lessonSlug));
  const nextLesson = courseAccess ? ALL_LESSONS.find(l => !doneLessons.has(l.slug)) : undefined;
  const houseTasks = has("house") ? await db.houseTask.findMany({ where: { userId: user.id }, select: { done: true } }) : [];
  const housePct = houseTasks.length ? Math.round((houseTasks.filter(t => t.done).length / houseTasks.length) * 100) : 0;

  const chosen = isPathKey(user.startingPoint) ? user.startingPoint : null;
  const pathInfo = chosen ? await pathStatus(user.id, chosen) : null;
  const myTools = JOURNEY.filter(j => has(j.key));
  const addOns = JOURNEY.filter(j => !has(j.key));
  const plan = hasProgram ? "House Hacker Program" : hasFounders ? "Founders Deal" : courseAccess && !myTools.length ? "Course" : myTools.length ? "Tools" : null;
  const nextTool = myTools[0];

  const sessionUrl = process.env.SESSION_URL;
  const groupUrl = process.env.GROUP_CALLS_URL || process.env.COMMUNITY_URL;
  const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-4xl font-bold mb-2">Welcome{user.name ? `, ${user.name}` : ""}.</h1>
        <p className="text-stone-500">{plan === "House Hacker Program" || plan === "Founders Deal" ? `You're in the ${plan}. Everything is unlocked.` : plan ? "Here's everything in your plan, and what you can add." : "Start free, then pick the tool for your first step."}</p>
      </div>

      {isProduct(locked) && (
        <p className="card p-4 text-sm bg-amber-50 border-amber-200 text-amber-900">Subscribe to {PRODUCTS[locked].name} to open it.</p>
      )}
      {isProduct(subscribed) && !owned.has(subscribed) && (
        <p className="card p-4 text-sm bg-stone-50">Payment received. Your access unlocks in a few seconds. Refresh if it doesn&apos;t appear.</p>
      )}
      {(purchased === "lifetime" || purchased === "program") && !hasLifetime && (
        <p className="card p-4 text-sm bg-stone-50">Payment received. Your access unlocks in a few seconds. Refresh if it doesn&apos;t appear.</p>
      )}
      {unlockAll && <p className="text-xs text-amber-700">DEV_UNLOCK_ALL is on: paywalls are bypassed locally.</p>}

      {!chosen && (
        <section>
          <h2 className="font-serif text-2xl font-bold mb-1">Where are you starting?</h2>
          <p className="text-sm text-stone-500 mb-4">Pick your path. You can switch any time.</p>
          <div className="grid md:grid-cols-2 gap-4">
            {Object.values(PATHS).map(p => (
              <form key={p.key} action={chooseStartingPoint} className="card p-6 flex flex-col">
                <input type="hidden" name="path" value={p.key} />
                <p className="label text-gold mb-1">{p.short}</p>
                <p className="font-serif text-2xl font-bold mb-1">{p.who}</p>
                <p className="text-sm text-stone-500 flex-1 mb-4">{p.goal}</p>
                <button className="btn">Start this path</button>
              </form>
            ))}
          </div>
        </section>
      )}

      {/* What to do next: the next open step on their path, else the course lesson, else their first tool, else the free planner. */}
      {pathInfo?.next ? (
        <div className="card p-8 bg-panel text-white !border-0 flex items-center justify-between gap-6 flex-wrap">
          <div>
            <p className="label !text-amber-300 mb-2">Your next step · {PATHS[chosen!].short} · {pathInfo.completed} of {pathInfo.steps.length} done</p>
            <p className="font-serif text-3xl font-bold mb-1">{pathInfo.next.title}</p>
            <p className="text-stone-300 text-sm">{pathInfo.next.body}</p>
          </div>
          <Link href={pathInfo.next.links[0].href} className="btn-gold">{pathInfo.next.links[0].label} →</Link>
        </div>
      ) : nextLesson ? (
        <div className="card p-8 bg-panel text-white !border-0 flex items-center justify-between gap-6 flex-wrap">
          <div>
            <p className="label !text-amber-300 mb-2">Your next step · {doneLessons.size} of {ALL_LESSONS.length} lessons done</p>
            <p className="font-serif text-3xl font-bold mb-1">{nextLesson.month}: {nextLesson.title}</p>
            <p className="text-stone-300 text-sm">{nextLesson.goal}</p>
          </div>
          <Link href={`/app/course/${nextLesson.slug}`} className="btn-gold">{doneLessons.size ? "Continue the course" : "Start the course"} →</Link>
        </div>
      ) : nextTool ? (
        <div className="card p-8 bg-panel text-white !border-0 flex items-center justify-between gap-6 flex-wrap">
          <div>
            <p className="label !text-amber-300 mb-2">Your next step</p>
            <p className="font-serif text-3xl font-bold mb-1">{nextTool.headline}</p>
            <p className="text-stone-300 text-sm">{PRODUCTS[nextTool.key].name}: {nextTool.kicker.toLowerCase()}.</p>
          </div>
          <Link href={PRODUCTS[nextTool.key].path} className="btn-gold">Open {PRODUCTS[nextTool.key].name} →</Link>
        </div>
      ) : (
        <div className="card p-8 bg-panel text-white !border-0 flex items-center justify-between gap-6 flex-wrap">
          <div>
            <p className="label !text-amber-300 mb-2">Start here</p>
            <p className="font-serif text-3xl font-bold mb-1">See how long it will take you to buy.</p>
            <p className="text-stone-300 text-sm">Try the free planner, then pick the tool for your first step.</p>
          </div>
          <Link href="/planner" className="btn-gold">Open the free planner →</Link>
        </div>
      )}

      {/* Founders and Program benefits */}
      {hasLifetime && (
        <section>
          <h2 className="font-serif text-2xl font-bold mb-4">{hasProgram ? "Your Program" : "Your Founders benefits"}</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {hasProgram && (
              <div className="card p-6 md:col-span-2 bg-amber-50 border-amber-200 flex items-center justify-between gap-4 flex-wrap">
                <div><p className="font-semibold">The House Hacker Program</p><p className="text-sm text-stone-600">Your 12-month roadmap, community and guidance.</p></div>
                <Link href="/app/program" className="btn-gold">Open the Program</Link>
              </div>
            )}
            <div className="card p-6">
              <p className="font-semibold">10 one-on-one calls</p>
              <p className="text-sm text-stone-500 mb-4">15 minutes each, from buying your home through setting up your house hack.</p>
              {sessionUrl ? <a href={sessionUrl} {...ext} className="btn">Book a call</a> : <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2">Booking link coming soon.</p>}
            </div>
            <div className="card p-6">
              <p className="font-semibold">Group calls, for life</p>
              <p className="text-sm text-stone-500 mb-4">Join any and all group calls we hold.</p>
              {groupUrl ? <a href={groupUrl} {...ext} className="btn">Join a group call</a> : <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2">Group call link coming soon.</p>}
            </div>
            <div className="card p-6">
              <p className="font-semibold">Help with your first renter</p>
              <p className="text-sm text-stone-500 mb-4">Bring your listing, price and screening criteria to a call. Covered in Months 7–9 of the course.</p>
              <Link href="/app/course/month-8" className="btn-ghost !border !border-stone-200">See the lessons</Link>
            </div>
            <div className="card p-6">
              <p className="font-semibold">Decision matrix, playbook and templates</p>
              <p className="text-sm text-stone-500 mb-4">Score where to live, house hack a rental, and use lease and roommate drafts.</p>
              <div className="flex gap-2 flex-wrap"><Link href="/app/house/matrix" className="btn-ghost !border !border-stone-200 !py-1.5 text-xs">Matrix</Link><Link href="/app/playbook" className="btn-ghost !border !border-stone-200 !py-1.5 text-xs">Renter Playbook</Link><Link href="/app/templates" className="btn-ghost !border !border-stone-200 !py-1.5 text-xs">Templates</Link></div>
            </div>
          </div>
        </section>
      )}

      {/* Course-only member: show the course; everyone else without it sees the offer */}
      {courseAccess && !hasLifetime && (
        <div className="card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="font-semibold">The Course</p><p className="text-sm text-stone-600">{doneLessons.size} of {ALL_LESSONS.length} lessons done. Includes the Renter Playbook and lease templates.</p></div>
          <Link href="/app/course" className="btn">Open the course</Link>
        </div>
      )}
      {!courseAccess && (
        <div className="card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="font-semibold">The Course · ${COURSE_PLAN.price} / month</p><p className="text-sm text-stone-600">{COURSE_PLAN.tagline}</p></div>
          <Link href="/app/course" className="btn">See the course</Link>
        </div>
      )}

      {/* Renter to Homeowner: a link for members, an offer for everyone else */}
      {renterAccess ? (
        <div className="card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="font-semibold">Renter to Homeowner</p><p className="text-sm text-stone-600">Your plan, dream vision, goal homes and sublease manager.</p></div>
          <Link href="/app/renter" className="btn">Open the renter program</Link>
        </div>
      ) : (
        <div className="card p-6 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="font-semibold">Renter to Homeowner · ${RENTER_PLAN.price} / month</p><p className="text-sm text-stone-600">{RENTER_PLAN.tagline}</p></div>
          <Link href="/app/renter" className="btn">See the program</Link>
        </div>
      )}

      {chosen && (
        <>
          <PathHub userId={user.id} pathKey={chosen} />
          <p className="text-sm text-stone-500">Looking for the other path? <Link href={PATHS[chosen === "renter" ? "owner" : "renter"].hub} className="text-gold font-semibold">{PATHS[chosen === "renter" ? "owner" : "renter"].label}</Link>.</p>
        </>
      )}

      {/* Their tools */}
      {myTools.length > 0 && !chosen && (
        <section>
          <h2 className="font-serif text-2xl font-bold mb-4">Your tools</h2>
          <ol className="space-y-3">
            {myTools.map(j => (
              <li key={j.key} className="card p-5 flex items-center gap-5 flex-wrap">
                <span className="font-serif text-2xl font-bold text-gold w-10 shrink-0">{j.step}</span>
                <div className="flex-1 min-w-56">
                  <p className="label mb-1">{j.kicker}</p>
                  <p className="font-semibold">{PRODUCTS[j.key].name}</p>
                  <p className="text-sm text-stone-500">{PRODUCTS[j.key].tagline}</p>
                  {j.key === "house" && houseTasks.length > 0 && (
                    <div className="mt-3 flex items-center gap-3"><div className="h-1.5 flex-1 max-w-48 bg-stone-100 rounded-full overflow-hidden"><div className="h-full bg-gold" style={{ width: `${housePct}%` }} /></div><span className="text-xs text-stone-400">{housePct}% of steps done</span></div>
                  )}
                </div>
                <Link href={PRODUCTS[j.key].path} className="btn">Open</Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Add-ons: only tools they don't have */}
      {addOns.length > 0 && !unlockAll && (
        <section>
          <h2 className="font-serif text-2xl font-bold mb-1">{myTools.length ? "Add to your plan" : "Choose your tools"}</h2>
          <p className="text-sm text-stone-500 mb-4">Monthly, cancel anytime.</p>
          <ul className="space-y-3">
            {addOns.map(j => (
              <li key={j.key} className="card p-5 flex items-center gap-5 flex-wrap">
                <span className="font-serif text-2xl font-bold text-stone-300 w-10 shrink-0">{j.step}</span>
                <div className="flex-1 min-w-56"><p className="font-semibold">{PRODUCTS[j.key].name}</p><p className="text-sm text-stone-500">{PRODUCTS[j.key].tagline}</p></div>
                <div className="flex items-center gap-4"><span className="text-sm text-stone-500"><span className="font-serif text-xl font-bold text-ink">{priceLabel(j.key)}</span> / month</span><SubscribeButton product={j.key} /></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!hasLifetime && !unlockAll && (
        <div className="grid md:grid-cols-2 gap-6">
          {(["lifetime", "program"] as const).map(k => (
            <div key={k} className="card p-8 flex flex-col">
              <p className="label text-gold mb-2">One-time payment</p>
              <h3 className="font-serif text-2xl font-bold mb-1">{OFFERS[k].name}</h3>
              <p className="text-sm text-stone-500 flex-1 mb-4">{OFFERS[k].tagline}</p>
              <p className="font-serif text-3xl font-bold mb-4">{offerPrice(k)}</p>
              <Link href={`/app/buy/${k}`} className="btn">{k === "lifetime" ? "Get everything" : "Join the Program"}</Link>
            </div>
          ))}
        </div>
      )}
      {hasLifetime && !hasProgram && !unlockAll && (
        <div className="card p-8 flex items-center justify-between gap-4 flex-wrap">
          <div><p className="label text-gold mb-1">Want more support?</p><p className="font-serif text-2xl font-bold">The House Hacker Program · {offerPrice("program")}</p><p className="text-sm text-stone-500">Community and hand-holding to buy in about 6 months and run your business by year-end.</p></div>
          <Link href="/app/buy/program" className="btn-gold">Learn more</Link>
        </div>
      )}

      {user.stripeCustomerId && (
        <form action="/api/billing/portal" method="POST">
          <button className="btn-ghost">Manage billing</button>
        </form>
      )}
    </div>
  );
}
