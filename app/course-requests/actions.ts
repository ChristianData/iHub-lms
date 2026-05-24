"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CourseRequestStatus, CourseRequestType, EnrollmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();
  if (!value) throw new Error(`${key} is required`);
  return value;
}

export async function createCourseRequestAction(formData: FormData) {
  const user = await requireUser(["STUDENT"]);
  const courseId = required(formData, "courseId");
  const type = required(formData, "type") as CourseRequestType;
  const reason = required(formData, "reason");
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new Error("Course not found.");
  if (type === "ADD" && !course.allowAddRequests) throw new Error("Add requests are disabled for this course.");
  if (type === "DROP" && !course.allowDropRequests) throw new Error("Drop requests are disabled for this course.");

  await prisma.courseRequest.create({
    data: {
      publicId: await nextSystemId(idPrefixes.COURSE_REQUEST),
      studentId: user.id,
      courseId,
      type,
      reason
    }
  });
  revalidatePath("/student/courses");
}

export async function reviewCourseRequestAction(formData: FormData) {
  await requireUser(["ADMIN", "MANAGER"]);
  const id = required(formData, "id");
  const decision = required(formData, "decision") as "APPROVED" | "REJECTED";
  const request = await prisma.courseRequest.findUnique({ where: { id } });
  if (!request || request.status !== "PENDING") redirect("/admin/course-requests");

  await prisma.$transaction(async (tx) => {
    if (decision === "APPROVED" && request.type === "ADD") {
      await tx.enrollment.upsert({
        where: { studentId_courseId: { studentId: request.studentId, courseId: request.courseId } },
        update: { status: EnrollmentStatus.ACTIVE },
        create: {
          publicId: await nextSystemId(idPrefixes.ENROLLMENT, tx),
          studentId: request.studentId,
          courseId: request.courseId,
          status: EnrollmentStatus.ACTIVE
        }
      });
    }
    if (decision === "APPROVED" && request.type === "DROP") {
      await tx.enrollment.updateMany({
        where: { studentId: request.studentId, courseId: request.courseId },
        data: { status: EnrollmentStatus.DROPPED }
      });
    }
    await tx.courseRequest.update({
      where: { id },
      data: { status: decision === "APPROVED" ? CourseRequestStatus.APPROVED : CourseRequestStatus.REJECTED }
    });
  });

  revalidatePath("/admin/course-requests");
  revalidatePath("/student/courses");
}
