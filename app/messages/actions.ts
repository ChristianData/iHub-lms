"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function markMessageReadAction(formData: FormData) {
  const user = await requireUser(["INSTRUCTOR", "STUDENT"]);
  const broadcastId = String(formData.get("broadcastId") || "");
  if (!broadcastId) return;
  await prisma.broadcastRead.upsert({
    where: { broadcastId_userId: { broadcastId, userId: user.id } },
    update: { readAt: new Date() },
    create: { broadcastId, userId: user.id }
  });
  revalidatePath("/messages");
  revalidatePath("/instructor/dashboard");
  revalidatePath("/student/dashboard");
}
