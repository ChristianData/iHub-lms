"use server";

import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";

async function requireCourseManager(courseId: string) {
  const user = await requireUser(["ADMIN", "MANAGER", "INSTRUCTOR"]);
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, instructorId: true }
  });

  if (!course) {
    throw new Error("Course not found.");
  }

  if (user.role === "INSTRUCTOR" && course.instructorId !== user.id) {
    throw new Error("You can only manage content for your assigned courses.");
  }

  return user;
}

function revalidateCourseContent(courseId: string) {
  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/instructor/courses");
  revalidatePath(`/instructor/courses/${courseId}`);
  revalidatePath("/student/courses");
}

export async function createCourseContentAction(formData: FormData) {
  const courseId = String(formData.get("courseId") || "");
  const title = String(formData.get("title") || "").trim();
  const linkUrl = String(formData.get("linkUrl") || "").trim();
  const pdf = formData.get("pdf");
  const user = await requireCourseManager(courseId);

  if (!title) {
    throw new Error("Title is required.");
  }

  if (pdf instanceof File && pdf.size > 0) {
    if (pdf.type !== "application/pdf" && !pdf.name.toLowerCase().endsWith(".pdf")) {
      throw new Error("Only PDF files can be uploaded.");
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "course-content");
    await mkdir(uploadDir, { recursive: true });

    const safeName = pdf.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const fileName = `${randomUUID()}-${safeName}`;
    const filePath = path.join(uploadDir, fileName);
    const bytes = Buffer.from(await pdf.arrayBuffer());

    await writeFile(filePath, bytes);
    await prisma.courseContent.create({
      data: {
        publicId: await nextSystemId(idPrefixes.COURSE_CONTENT),
        title,
        type: "PDF",
        url: `/uploads/course-content/${fileName}`,
        fileName: pdf.name,
        courseId,
        uploadedById: user.id
      }
    });
  } else if (linkUrl) {
    await prisma.courseContent.create({
      data: {
        publicId: await nextSystemId(idPrefixes.COURSE_CONTENT),
        title,
        type: "LINK",
        url: linkUrl,
        courseId,
        uploadedById: user.id
      }
    });
  } else {
    throw new Error("Upload a PDF or provide a link.");
  }

  revalidateCourseContent(courseId);
}

export async function deleteCourseContentAction(formData: FormData) {
  const id = String(formData.get("id") || "");
  const courseId = String(formData.get("courseId") || "");

  await requireCourseManager(courseId);
  await prisma.courseContent.delete({ where: { id } });
  revalidateCourseContent(courseId);
}
