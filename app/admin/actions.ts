"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import {
  BroadcastStatus,
  CourseStatus,
  EnrollmentStatus,
  ManagerApprovalStatus,
  ManagerApprovalType,
  PaymentStatus,
  Role,
  UserStatus
} from "@prisma/client";

const adminRoles = [Role.ADMIN, Role.MANAGER];

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();

  if (!value) {
    throw new Error(`${key} is required`);
  }

  return value;
}

function selectedCourseIds(formData: FormData) {
  const ids = formData
    .getAll("courseIds")
    .map((value) => String(value))
    .filter(Boolean);

  if (ids.length > 3) {
    throw new Error("Students can be assigned to a maximum of 3 courses.");
  }

  return ids;
}

async function nextStudentUserId() {
  const count = await prisma.user.count({ where: { role: Role.STUDENT } });
  return `STU-${String(count + 1).padStart(4, "0")}`;
}

async function requireAdminOrManager() {
  return requireUser(adminRoles);
}

export async function createCourseAction(formData: FormData) {
  await requireAdminOrManager();

  const instructorId = String(formData.get("instructorId") || "");

  await prisma.course.create({
    data: {
      code: required(formData, "code").toUpperCase(),
      title: required(formData, "title"),
      description: required(formData, "description"),
      status: CourseStatus.ACTIVE,
      initialCoursePassword: String(formData.get("initialCoursePassword") || "").trim() || null,
      allowAddRequests: String(formData.get("allowAddRequests") || "") === "on",
      allowDropRequests: String(formData.get("allowDropRequests") || "") === "on",
      instructorId: instructorId || null
    }
  });

  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
}

export async function createInstructorAction(formData: FormData) {
  await requireAdminOrManager();

  const username = required(formData, "username").toLowerCase();

  await prisma.user.create({
    data: {
      name: required(formData, "name"),
      email: required(formData, "email").toLowerCase(),
      username,
      passwordHash: hashPassword(String(formData.get("password") || "Instructor@123")),
      role: Role.INSTRUCTOR,
      focus: required(formData, "focus")
    }
  });

  revalidatePath("/admin/instructors");
}

export async function createManagerAction(formData: FormData) {
  await requireUser([Role.ADMIN]);

  const username = required(formData, "username").toLowerCase();
  const email = required(formData, "email").toLowerCase();
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }]
    },
    select: { username: true, email: true }
  });

  if (existing) {
    const message =
      existing.username === username
        ? `Username "${username}" is already in use. Choose a different username.`
        : `Email "${email}" is already in use. Choose a different email.`;
    redirect(`/admin/managers?error=${encodeURIComponent(message)}`);
  }

  await prisma.user.create({
    data: {
      name: required(formData, "name"),
      email,
      username,
      passwordHash: hashPassword(String(formData.get("password") || "Manager@123")),
      role: Role.MANAGER,
      contactNumber: String(formData.get("contactNumber") || "").trim() || null,
      country: String(formData.get("country") || "").trim() || null,
      city: String(formData.get("city") || "").trim() || null
    }
  });

  revalidatePath("/admin/managers");
  revalidatePath("/admin/dashboard");
}

export async function createStudentAction(formData: FormData) {
  await requireAdminOrManager();

  const courseIds = selectedCourseIds(formData);
  const username = required(formData, "username").toLowerCase();

  await prisma.user.create({
    data: {
      userId: await nextStudentUserId(),
      name: required(formData, "name"),
      email: required(formData, "email").toLowerCase(),
      username,
      passwordHash: hashPassword(String(formData.get("password") || "Student@123")),
      role: Role.STUDENT,
      contactNumber: required(formData, "contactNumber"),
      gender: required(formData, "gender"),
      country: required(formData, "country"),
      city: required(formData, "city"),
      educationLevel: required(formData, "educationLevel"),
      paymentStatus: required(formData, "paymentStatus") as PaymentStatus,
      cohort: required(formData, "cohort").toUpperCase(),
      mustChangePassword: true,
      enrollments: courseIds.length
        ? {
            create: courseIds.map((courseId) => ({
              courseId,
              status: EnrollmentStatus.ACTIVE
            }))
          }
        : undefined
    }
  });

  revalidatePath("/admin/students");
  revalidatePath("/admin/dashboard");
}

export async function createBroadcastAction(formData: FormData) {
  const user = await requireAdminOrManager();

  await prisma.broadcast.create({
    data: {
      title: required(formData, "title"),
      message: required(formData, "message"),
      audience: required(formData, "audience"),
      status: BroadcastStatus.SENT,
      authorId: user.id
    }
  });

  revalidatePath("/admin/broadcasts");
}

export async function updateCourseAction(formData: FormData) {
  await requireAdminOrManager();

  const id = required(formData, "id");
  const instructorId = String(formData.get("instructorId") || "");
  const status = required(formData, "status") as CourseStatus;

  await prisma.course.update({
    where: { id },
    data: {
      code: required(formData, "code").toUpperCase(),
      title: required(formData, "title"),
      description: required(formData, "description"),
      status,
      initialCoursePassword: String(formData.get("initialCoursePassword") || "").trim() || null,
      allowAddRequests: String(formData.get("allowAddRequests") || "") === "on",
      allowDropRequests: String(formData.get("allowDropRequests") || "") === "on",
      instructorId: instructorId || null
    }
  });

  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
  revalidatePath("/instructor/courses");
  revalidatePath("/student/courses");
}

export async function deleteCourseAction(formData: FormData) {
  await requireAdminOrManager();

  const id = required(formData, "id");
  await deleteCoursesById([id]);

  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/students");
}

async function deleteCoursesById(ids: string[]) {
  if (!ids.length) {
    return;
  }

  const assessments = await prisma.assessment.findMany({
    where: { courseId: { in: ids } },
    select: { id: true }
  });
  const assessmentIds = assessments.map((assessment) => assessment.id);
  const sessions = await prisma.attendanceSession.findMany({
    where: { courseId: { in: ids } },
    select: { id: true }
  });
  const sessionIds = sessions.map((session) => session.id);

  await prisma.$transaction([
    prisma.submissionAnswer.deleteMany({ where: { submission: { assessmentId: { in: assessmentIds } } } }),
    prisma.submission.deleteMany({ where: { assessmentId: { in: assessmentIds } } }),
    prisma.assessmentOption.deleteMany({ where: { question: { assessmentId: { in: assessmentIds } } } }),
    prisma.assessmentQuestion.deleteMany({ where: { assessmentId: { in: assessmentIds } } }),
    prisma.courseContent.deleteMany({ where: { courseId: { in: ids } } }),
    prisma.assessment.deleteMany({ where: { courseId: { in: ids } } }),
    prisma.attendanceRecord.deleteMany({ where: { sessionId: { in: sessionIds } } }),
    prisma.attendanceSession.deleteMany({ where: { courseId: { in: ids } } }),
    prisma.courseRequest.deleteMany({ where: { courseId: { in: ids } } }),
    prisma.broadcastRead.deleteMany({ where: { broadcast: { courseId: { in: ids } } } }),
    prisma.broadcast.deleteMany({ where: { courseId: { in: ids } } }),
    prisma.lesson.deleteMany({ where: { courseId: { in: ids } } }),
    prisma.enrollment.deleteMany({ where: { courseId: { in: ids } } }),
    prisma.course.deleteMany({ where: { id: { in: ids } } })
  ]);
}

export async function bulkCourseAction(formData: FormData) {
  await requireAdminOrManager();

  const action = required(formData, "bulkAction");
  const courseIds = formData
    .getAll("courseIds")
    .map((value) => String(value))
    .filter(Boolean);

  if (action === "delete") {
    await deleteCoursesById(courseIds);
  }

  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/students");
}

export async function updateStudentAction(formData: FormData) {
  await requireAdminOrManager();

  const id = required(formData, "id");
  const courseIds = selectedCourseIds(formData);
  const password = String(formData.get("password") || "").trim();

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id, role: Role.STUDENT },
      data: {
        name: required(formData, "name"),
        email: required(formData, "email").toLowerCase(),
        username: required(formData, "username").toLowerCase(),
        status: required(formData, "status") as UserStatus,
        contactNumber: required(formData, "contactNumber"),
        paymentStatus: required(formData, "paymentStatus") as PaymentStatus,
        cohort: required(formData, "cohort").toUpperCase(),
        gender: required(formData, "gender"),
        country: required(formData, "country"),
        city: required(formData, "city"),
        educationLevel: required(formData, "educationLevel"),
        ...(password ? { passwordHash: hashPassword(password), mustChangePassword: true } : {})
      }
    });

    await tx.enrollment.deleteMany({ where: { studentId: id } });

    if (courseIds.length) {
      await tx.enrollment.createMany({
        data: courseIds.map((courseId) => ({
          studentId: id,
          courseId,
          status: EnrollmentStatus.ACTIVE
        }))
      });
    }
  });

  revalidatePath("/admin/students");
  revalidatePath("/admin/dashboard");
}

function parseCsv(text: string) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "")));
}

export async function bulkUploadStudentsAction(formData: FormData) {
  await requireAdminOrManager();
  const file = formData.get("csv");
  if (!(file instanceof File) || !file.size) throw new Error("Upload a CSV file.");

  const rows = parseCsv(await file.text());
  const dataRows = rows.slice(1);
  const errors: string[] = [];
  let imported = 0;

  for (let index = 0; index < dataRows.length; index += 1) {
    const rowNumber = index + 2;
    const [name, email, gender, contactNumber, country, city, educationLevel, courseTitle, username, password] =
      dataRows[index];

    if (!name || !email || !gender || !contactNumber || !country || !city || !educationLevel || !courseTitle || !username || !password) {
      errors.push(`Row ${rowNumber}: Missing required field.`);
      continue;
    }

    const [existing, course] = await Promise.all([
      prisma.user.findFirst({ where: { OR: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }] } }),
      prisma.course.findFirst({ where: { title: { equals: courseTitle } } })
    ]);

    if (existing) {
      errors.push(`Row ${rowNumber}: Email or username already exists.`);
      continue;
    }

    if (!course) {
      errors.push(`Row ${rowNumber}: Course "${courseTitle}" was not found.`);
      continue;
    }

    await prisma.user.create({
      data: {
        userId: await nextStudentUserId(),
        name,
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        passwordHash: hashPassword(password),
        role: Role.STUDENT,
        contactNumber,
        gender,
        country,
        city,
        educationLevel,
        mustChangePassword: true,
        enrollments: { create: { courseId: course.id, status: EnrollmentStatus.ACTIVE } }
      }
    });
    imported += 1;
  }

  revalidatePath("/admin/students");
  const params = new URLSearchParams({
    totalRows: String(dataRows.length),
    imported: String(imported),
    failed: String(errors.length),
    errors: errors.slice(0, 8).join(" | ")
  });
  redirect(`/admin/students?${params.toString()}`);
}

export async function bulkStudentAction(formData: FormData) {
  await requireAdminOrManager();

  const action = required(formData, "bulkAction");
  const studentIds = formData
    .getAll("studentIds")
    .map((value) => String(value))
    .filter(Boolean);

  if (!studentIds.length) {
    return;
  }

  if (action === "drop") {
    await prisma.enrollment.updateMany({
      where: { studentId: { in: studentIds }, status: EnrollmentStatus.ACTIVE },
      data: { status: EnrollmentStatus.DROPPED }
    });
  }

  if (action === "complete") {
    await prisma.enrollment.updateMany({
      where: { studentId: { in: studentIds }, status: EnrollmentStatus.ACTIVE },
      data: { status: EnrollmentStatus.COMPLETED }
    });
  }

  if (action === "delete") {
    await prisma.$transaction([
      prisma.submissionAnswer.deleteMany({ where: { submission: { studentId: { in: studentIds } } } }),
      prisma.broadcastRead.deleteMany({ where: { userId: { in: studentIds } } }),
      prisma.courseRequest.deleteMany({ where: { studentId: { in: studentIds } } }),
      prisma.attendanceRecord.deleteMany({ where: { studentId: { in: studentIds } } }),
      prisma.submission.deleteMany({ where: { studentId: { in: studentIds } } }),
      prisma.enrollment.deleteMany({ where: { studentId: { in: studentIds } } }),
      prisma.user.deleteMany({ where: { id: { in: studentIds }, role: Role.STUDENT } })
    ]);
  }

  revalidatePath("/admin/students");
  revalidatePath("/admin/dashboard");
  revalidatePath("/student/courses");
}

export async function deleteStudentAction(formData: FormData) {
  await requireAdminOrManager();

  const id = required(formData, "id");

  await prisma.$transaction([
    prisma.submissionAnswer.deleteMany({ where: { submission: { studentId: id } } }),
    prisma.broadcastRead.deleteMany({ where: { userId: id } }),
    prisma.courseRequest.deleteMany({ where: { studentId: id } }),
    prisma.attendanceRecord.deleteMany({ where: { studentId: id } }),
    prisma.submission.deleteMany({ where: { studentId: id } }),
    prisma.enrollment.deleteMany({ where: { studentId: id } }),
    prisma.user.delete({ where: { id, role: Role.STUDENT } })
  ]);

  revalidatePath("/admin/students");
  revalidatePath("/admin/dashboard");
}

export async function updateInstructorAction(formData: FormData) {
  await requireAdminOrManager();

  const id = required(formData, "id");
  const password = String(formData.get("password") || "").trim();

  await prisma.user.update({
    where: { id, role: Role.INSTRUCTOR },
    data: {
      name: required(formData, "name"),
      email: required(formData, "email").toLowerCase(),
      username: required(formData, "username").toLowerCase(),
      focus: required(formData, "focus"),
      status: required(formData, "status") as "ACTIVE" | "INACTIVE",
      ...(password ? { passwordHash: hashPassword(password) } : {})
    }
  });

  revalidatePath("/admin/instructors");
  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
}

export async function deleteInstructorAction(formData: FormData) {
  const user = await requireAdminOrManager();

  const id = required(formData, "id");

  if (user.role === Role.MANAGER) {
    const instructor = await prisma.user.findFirst({
      where: { id, role: Role.INSTRUCTOR },
      select: { id: true, name: true, userId: true, username: true }
    });

    if (!instructor) {
      throw new Error("Instructor not found.");
    }

    await prisma.managerApprovalRequest.create({
      data: {
        type: ManagerApprovalType.DELETE_INSTRUCTOR,
        managerId: user.id,
        targetUserId: instructor.id,
        targetName: instructor.name,
        targetUserIdLabel: instructor.userId || instructor.username,
        reason: String(formData.get("reason") || "").trim() || null
      }
    });

    revalidatePath("/admin/manager-approvals");
    revalidatePath("/admin/instructors");
    return;
  }

  await deleteInstructorsById([id]);

  revalidatePath("/admin/instructors");
  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
}

async function deleteInstructorsById(ids: string[]) {
  if (!ids.length) {
    return;
  }

  await prisma.$transaction([
    prisma.attendanceRecord.updateMany({ where: { recordedById: { in: ids } }, data: { recordedById: null } }),
    prisma.course.updateMany({ where: { instructorId: { in: ids } }, data: { instructorId: null } }),
    prisma.user.deleteMany({ where: { id: { in: ids }, role: Role.INSTRUCTOR } })
  ]);
}

export async function bulkInstructorAction(formData: FormData) {
  const user = await requireAdminOrManager();

  const action = required(formData, "bulkAction");
  const instructorIds = formData
    .getAll("instructorIds")
    .map((value) => String(value))
    .filter(Boolean);

  if (action === "delete" && user.role === Role.MANAGER) {
    const instructors = await prisma.user.findMany({
      where: { id: { in: instructorIds }, role: Role.INSTRUCTOR },
      select: { id: true, name: true, userId: true, username: true }
    });

    await prisma.managerApprovalRequest.createMany({
      data: instructors.map((instructor) => ({
        type: ManagerApprovalType.DELETE_INSTRUCTOR,
        managerId: user.id,
        targetUserId: instructor.id,
        targetName: instructor.name,
        targetUserIdLabel: instructor.userId || instructor.username,
        reason: "Bulk instructor deletion request"
      }))
    });
  } else if (action === "delete") {
    await deleteInstructorsById(instructorIds);
  }

  revalidatePath("/admin/instructors");
  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
}

export async function reviewManagerApprovalAction(formData: FormData) {
  const user = await requireUser([Role.ADMIN]);
  const id = required(formData, "id");
  const decision = required(formData, "decision") as "APPROVED" | "REJECTED";

  const request = await prisma.managerApprovalRequest.findUnique({
    where: { id },
    include: { manager: { select: { name: true } } }
  });

  if (!request || request.status !== ManagerApprovalStatus.PENDING) {
    throw new Error("Pending approval request not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.managerApprovalRequest.update({
      where: { id },
      data: {
        status: decision === "APPROVED" ? ManagerApprovalStatus.APPROVED : ManagerApprovalStatus.REJECTED,
        reviewedById: user.id,
        reviewedAt: new Date()
      }
    });

    if (decision === "APPROVED" && request.type === ManagerApprovalType.DELETE_INSTRUCTOR && request.targetUserId) {
      await tx.attendanceRecord.updateMany({
        where: { recordedById: request.targetUserId },
        data: { recordedById: null }
      });
      await tx.course.updateMany({
        where: { instructorId: request.targetUserId },
        data: { instructorId: null }
      });
      await tx.user.deleteMany({
        where: { id: request.targetUserId, role: Role.INSTRUCTOR }
      });
    }
  });

  revalidatePath("/admin/manager-approvals");
  revalidatePath("/admin/instructors");
  revalidatePath("/admin/courses");
  revalidatePath("/admin/dashboard");
}
