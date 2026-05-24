"use server";

import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { BroadcastStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();
  if (!value) throw new Error(`${key} is required`);
  return value;
}

async function saveAttachment(formData: FormData) {
  const link = String(formData.get("attachmentLink") || "").trim();
  if (link) return { attachmentUrl: link, attachmentType: "LINK" };

  const file = formData.get("attachment");
  if (!(file instanceof File) || !file.size) return { attachmentUrl: null, attachmentType: null };

  const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
  if (!allowed.includes(file.type)) {
    throw new Error("Attachment must be a PDF, image, or link.");
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "broadcasts");
  await fs.mkdir(uploadDir, { recursive: true });
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const fileName = `${Date.now()}-${safeName}`;
  await fs.writeFile(path.join(uploadDir, fileName), Buffer.from(await file.arrayBuffer()));

  return {
    attachmentUrl: `/uploads/broadcasts/${fileName}`,
    attachmentType: file.type === "application/pdf" ? "PDF" : "IMAGE"
  };
}

function revalidateBroadcasts() {
  revalidatePath("/admin/broadcasts");
  revalidatePath("/instructor/broadcasts");
  revalidatePath("/student/broadcasts");
  revalidatePath("/student/dashboard");
}

export async function createBroadcastPostAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "MANAGER", "INSTRUCTOR"]);
  const courseId = String(formData.get("courseId") || "").trim() || null;
  const audience = user.role === "ADMIN" || user.role === "MANAGER" ? required(formData, "audience") : "Course";

  if (user.role === "INSTRUCTOR") {
    if (!courseId) throw new Error("Select a course.");
    const course = await prisma.course.findFirst({ where: { id: courseId, instructorId: user.id } });
    if (!course) throw new Error("You can only post to courses you teach.");
  }

  const attachment = await saveAttachment(formData);
  await prisma.broadcast.create({
    data: {
      publicId: await nextSystemId(idPrefixes.BROADCAST),
      title: required(formData, "title"),
      message: required(formData, "message"),
      audience,
      courseId: audience === "Course" || courseId ? courseId : null,
      status: BroadcastStatus.SENT,
      authorId: user.id,
      ...attachment
    }
  });

  revalidateBroadcasts();
}

export async function updateBroadcastPostAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "MANAGER", "INSTRUCTOR"]);
  const id = required(formData, "id");
  const existing = await prisma.broadcast.findUnique({ where: { id } });
  if (!existing) throw new Error("Broadcast not found.");
  if (user.role === "INSTRUCTOR" && existing.authorId !== user.id) {
    throw new Error("You can only edit your own course broadcasts.");
  }

  const courseId = String(formData.get("courseId") || "").trim() || null;
  if (user.role === "INSTRUCTOR") {
    const course = await prisma.course.findFirst({ where: { id: courseId || "", instructorId: user.id } });
    if (!course) throw new Error("You can only post to courses you teach.");
  }

  const attachment = await saveAttachment(formData);
  await prisma.broadcast.update({
    where: { id },
    data: {
      title: required(formData, "title"),
      message: required(formData, "message"),
      audience: user.role === "ADMIN" || user.role === "MANAGER" ? required(formData, "audience") : "Course",
      courseId,
      ...(attachment.attachmentUrl ? attachment : {})
    }
  });

  revalidateBroadcasts();
}

export async function deleteBroadcastPostAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "MANAGER", "INSTRUCTOR"]);
  const id = required(formData, "id");
  const existing = await prisma.broadcast.findUnique({ where: { id } });
  if (!existing) return;
  if (user.role === "INSTRUCTOR" && existing.authorId !== user.id) {
    throw new Error("You can only delete your own course broadcasts.");
  }

  await prisma.$transaction([
    prisma.broadcastRead.deleteMany({ where: { broadcastId: id } }),
    prisma.broadcast.delete({ where: { id } })
  ]);
  revalidateBroadcasts();
}
