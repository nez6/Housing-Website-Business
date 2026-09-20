"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { hasCourse } from "@/lib/entitlements";
import { ALL_LESSONS } from "@/lib/course";

// Toggle a lesson complete / not complete for the signed-in course member.
export async function toggleLesson(formData: FormData) {
  const user = await requireUser();
  if (!(await hasCourse(user.id))) return;
  const slug = String(formData.get("slug") ?? "");
  if (!ALL_LESSONS.some(l => l.slug === slug)) return;
  const key = { userId_lessonSlug: { userId: user.id, lessonSlug: slug } };
  const done = await db.courseProgress.findUnique({ where: key });
  if (done) await db.courseProgress.delete({ where: key });
  else await db.courseProgress.create({ data: { userId: user.id, lessonSlug: slug } });
  revalidatePath("/app/course", "layout");
}
