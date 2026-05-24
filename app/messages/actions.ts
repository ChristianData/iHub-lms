"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";

export async function markMessageReadAction(formData: FormData) {
  const user = await requireUser(["INSTRUCTOR", "STUDENT"]);
  const broadcastId = String(formData.get("broadcastId") || "");
  if (!broadcastId) return;
  await prisma.broadcastRead.upsert({
    where: { broadcastId_userId: { broadcastId, userId: user.id } },
    update: { readAt: new Date() },
    create: {
      publicId: await nextSystemId(idPrefixes.BROADCAST_READ),
      broadcastId,
      userId: user.id
    }
  });
  revalidatePath("/messages");
  revalidatePath("/instructor/dashboard");
  revalidatePath("/student/dashboard");
}
