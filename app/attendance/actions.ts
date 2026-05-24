"use server";

import { revalidatePath } from "next/cache";
import { AttendanceStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();

  if (!value) {
    throw new Error(`${key} is required`);
  }

  return value;
}

export async function recordAttendanceAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "MANAGER", "INSTRUCTOR"]);
  const courseId = required(formData, "courseId");
  const date = new Date(required(formData, "date"));
  const title = String(formData.get("title") || "").trim() || "Class session";

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      enrollments: {
        where: { status: "ACTIVE" },
        include: { student: true },
        orderBy: { student: { name: "asc" } }
      }
    }
  });

  if (!course) {
    throw new Error("Course not found.");
  }

  if (user.role === "INSTRUCTOR" && course.instructorId !== user.id) {
    throw new Error("You can only record attendance for assigned courses.");
  }

  await prisma.$transaction(async (tx) => {
    const session = await tx.attendanceSession.create({
      data: {
        publicId: await nextSystemId(idPrefixes.ATTENDANCE_SESSION, tx),
        title,
        date,
        courseId
      }
    });

    await tx.attendanceRecord.createMany({
      data: await Promise.all(course.enrollments.map(async (enrollment) => {
        const rawStatus = String(formData.get(`attendance_${enrollment.studentId}`) || "ABSENT");

        return {
          publicId: await nextSystemId(idPrefixes.ATTENDANCE_RECORD, tx),
          sessionId: session.id,
          studentId: enrollment.studentId,
          studentName: enrollment.student.name,
          status: rawStatus === "PRESENT" ? AttendanceStatus.PRESENT : AttendanceStatus.ABSENT,
          recordedById: user.id
        };
      }))
    });
  });

  revalidatePath("/instructor/attendance");
  revalidatePath("/admin/attendance");
  revalidatePath("/admin/dashboard");
  revalidatePath("/instructor/dashboard");
  revalidatePath("/student/dashboard");
}
