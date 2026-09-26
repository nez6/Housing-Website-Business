"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PATHS, isPathKey } from "@/lib/paths";

// Save which path the member is on, then take them to it.
export async function chooseStartingPoint(formData: FormData) {
  const user = await requireUser();
  const path = String(formData.get("path") ?? "");
  if (!isPathKey(path)) return;
  await db.user.update({ where: { id: user.id }, data: { startingPoint: path } });
  revalidatePath("/app");
  redirect(PATHS[path].hub);
}
