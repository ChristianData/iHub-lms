"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";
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

const adminRoles = [Role.ADMIN, Role.SENIOR_MANAGER, Role.FINANCE_ADMIN, Role.MANAGER];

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

function selectedCohortCourseIds(formData: FormData) {
  return formData
    .getAll("cohortCourseIds")
    .map((value) => String(value))
    .filter(Boolean);
}

async function existingUserMessage(username: string, email: string) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { username: true, email: true }
  });

  if (!existing) {
    return null;
  }

  return existing.username === username
    ? `Username "${username}" is already in use. Choose a different username.`
    : `Email "${email}" is already in use. Choose a different email.`;
}

async function requireAdminOrManager() {
  return requireUser(adminRoles);
}

export async function createCourseAction(formData: FormData) {
  await requireAdminOrManager();

  const instructorId = String(formData.get("instructorId") || "");

  await prisma.course.create({
    data: {
      publicId: await nextSystemId(idPrefixes.COURSE),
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
  const email = required(formData, "email").toLowerCase();
  const duplicateMessage = await existingUserMessage(username, email);

  if (duplicateMessage) {
    redirect(`/admin/instructors?error=${encodeURIComponent(duplicateMessage)}`);
  }

  await prisma.user.create({
    data: {
      userId: await nextSystemId(idPrefixes.INSTRUCTOR),
      name: required(formData, "name"),
      email,
      username,
      passwordHash: hashPassword(String(formData.get("password") || "iHub@pass")),
      role: Role.INSTRUCTOR,
      focus: required(formData, "focus"),
      mustChangePassword: true
    }
  });

  revalidatePath("/admin/instructors");
}

export async function createManagerAction(formData: FormData) {
  await requireUser([Role.ADMIN]);

  const username = required(formData, "username").toLowerCase();
  const email = required(formData, "email").toLowerCase();
  const duplicateMessage = await existingUserMessage(username, email);

  if (duplicateMessage) {
    redirect(`/admin/managers?error=${encodeURIComponent(duplicateMessage)}`);
  }

  await prisma.user.create({
    data: {
      userId: await nextSystemId(idPrefixes.MANAGER),
      name: required(formData, "name"),
      email,
      username,
      passwordHash: hashPassword(String(formData.get("password") || "iHub@pass")),
      role: Role.MANAGER,
      contactNumber: String(formData.get("contactNumber") || "").trim() || null,
      country: String(formData.get("country") || "").trim() || null,
      city: String(formData.get("city") || "").trim() || null,
      mustChangePassword: true
    }
  });

  revalidatePath("/admin/managers");
  revalidatePath("/admin/dashboard");
}

export async function createStudentAction(formData: FormData) {
  await requireAdminOrManager();

  const courseIds = selectedCourseIds(formData);
  const username = required(formData, "username").toLowerCase();
  const email = required(formData, "email").toLowerCase();
  const cohortId = required(formData, "cohortId");

  if (!courseIds.length) {
    redirect(`/admin/students/enroll?error=${encodeURIComponent("Select at least one course for the student.")}`);
  }
  const duplicateMessage = await existingUserMessage(username, email);

  if (duplicateMessage) {
    redirect(`/admin/students/enroll?error=${encodeURIComponent(duplicateMessage)}`);
  }

  const cohort = await prisma.cohort.findFirst({
    where: { id: cohortId, isActive: true },
    select: { id: true, name: true }
  });

  if (!cohort) {
    redirect(`/admin/students/enroll?error=${encodeURIComponent("Select an active cohort before enrolling the student.")}`);
  }

  const cohortMembershipPublicId = await nextSystemId(idPrefixes.COHORT_STUDENT);
  const enrollmentCreates = await Promise.all(
    courseIds.map(async (courseId) => ({
      publicId: await nextSystemId(idPrefixes.ENROLLMENT),
      courseId,
      status: EnrollmentStatus.ACTIVE
    }))
  );

  await prisma.user.create({
    data: {
      userId: await nextSystemId(idPrefixes.STUDENT),
      name: required(formData, "name"),
      email,
      username,
      passwordHash: hashPassword(String(formData.get("password") || "iHub@pass")),
      role: Role.STUDENT,
      contactNumber: required(formData, "contactNumber"),
      gender: required(formData, "gender"),
      country: required(formData, "country"),
      city: required(formData, "city"),
      educationLevel: required(formData, "educationLevel"),
      paymentStatus: required(formData, "paymentStatus") as PaymentStatus,
      cohort: cohort.name,
      cohortId: cohort.id,
      mustChangePassword: true,
      cohortMemberships: { create: { publicId: cohortMembershipPublicId, cohortId: cohort.id } },
      enrollments: courseIds.length
        ? {
            create: enrollmentCreates
          }
        : undefined
    }
  });

  revalidatePath("/admin/students");
  revalidatePath("/admin/students/enroll");
  revalidatePath("/admin/dashboard");
  redirect("/admin/students");
}

export async function bulkCohortStudentStatusAction(formData: FormData) {
  await requireAdminOrManager();

  const cohortId = required(formData, "cohortId");
  const status = required(formData, "status") as "PENDING" | "COMPLETED";
  const studentIds = formData
    .getAll("studentIds")
    .map((value) => String(value))
    .filter(Boolean);

  if (!studentIds.length) {
    return;
  }

  await prisma.cohortStudent.updateMany({
    where: { cohortId, studentId: { in: studentIds } },
    data: { status }
  });

  revalidatePath(`/admin/cohorts/${cohortId}/view`);
  revalidatePath("/admin/cohorts");
}

export async function createBroadcastAction(formData: FormData) {
  const user = await requireAdminOrManager();

  await prisma.broadcast.create({
    data: {
      publicId: await nextSystemId(idPrefixes.BROADCAST),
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
    prisma.cohortCourse.deleteMany({ where: { courseId: { in: ids } } }),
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
  const cohortId = required(formData, "cohortId");
  const cohort = await prisma.cohort.findFirst({
    where: { id: cohortId },
    select: { id: true, name: true }
  });

  if (!cohort) {
    throw new Error("Selected cohort was not found.");
  }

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
        cohort: cohort.name,
        cohortId: cohort.id,
        gender: required(formData, "gender"),
        country: required(formData, "country"),
        city: required(formData, "city"),
        educationLevel: required(formData, "educationLevel"),
        ...(password ? { passwordHash: hashPassword(password), mustChangePassword: true } : {})
      }
    });
    await tx.cohortStudent.upsert({
      where: { cohortId_studentId: { cohortId: cohort.id, studentId: id } },
      update: {},
      create: {
        publicId: await nextSystemId(idPrefixes.COHORT_STUDENT, tx),
        cohortId: cohort.id,
        studentId: id
      }
    });

    await tx.enrollment.deleteMany({ where: { studentId: id } });

    if (courseIds.length) {
      await tx.enrollment.createMany({
        data: await Promise.all(
          courseIds.map(async (courseId) => ({
            publicId: await nextSystemId(idPrefixes.ENROLLMENT, tx),
            studentId: id,
            courseId,
            status: EnrollmentStatus.ACTIVE
          }))
        )
      });
    }
  });

  revalidatePath("/admin/students");
  revalidatePath("/admin/dashboard");
}

export async function createCohortAction(formData: FormData) {
  await requireAdminOrManager();

  const courseIds = selectedCohortCourseIds(formData);

  await prisma.cohort.create({
    data: {
      publicId: await nextSystemId(idPrefixes.COHORT),
      name: required(formData, "name").toUpperCase(),
      startDate: new Date(required(formData, "startDate")),
      endDate: new Date(required(formData, "endDate")),
      isActive: String(formData.get("isActive") || "") === "on",
      courses: courseIds.length
        ? {
            create: courseIds.map((courseId) => ({ courseId }))
          }
        : undefined
    }
  });

  revalidatePath("/admin/cohorts");
  revalidatePath("/admin/students");
}

export async function updateCohortAction(formData: FormData) {
  await requireAdminOrManager();

  const id = required(formData, "id");
  const courseIds = selectedCohortCourseIds(formData);

  await prisma.$transaction(async (tx) => {
    await tx.cohort.update({
      where: { id },
      data: {
        name: required(formData, "name").toUpperCase(),
        startDate: new Date(required(formData, "startDate")),
        endDate: new Date(required(formData, "endDate")),
        isActive: String(formData.get("isActive") || "") === "on"
      }
    });
    await tx.cohortCourse.deleteMany({ where: { cohortId: id } });
    if (courseIds.length) {
      await tx.cohortCourse.createMany({
        data: courseIds.map((courseId) => ({ cohortId: id, courseId }))
      });
    }
    const cohort = await tx.cohort.findUnique({ where: { id }, select: { name: true } });
    if (cohort) {
      await tx.user.updateMany({ where: { cohortId: id }, data: { cohort: cohort.name } });
    }
  });

  revalidatePath("/admin/cohorts");
  revalidatePath("/admin/students");
  redirect("/admin/cohorts");
}

export async function deleteCohortAction(formData: FormData) {
  await requireAdminOrManager();

  const id = required(formData, "id");
  await prisma.$transaction([
    prisma.user.updateMany({ where: { cohortId: id }, data: { cohortId: null, cohort: null } }),
    prisma.cohortStudent.deleteMany({ where: { cohortId: id } }),
    prisma.cohortCourse.deleteMany({ where: { cohortId: id } }),
    prisma.cohort.delete({ where: { id } })
  ]);

  revalidatePath("/admin/cohorts");
  revalidatePath("/admin/students");
}

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function bulkUploadStudentsAction(formData: FormData) {
  await requireAdminOrManager();
  const file = formData.get("csv");
  if (!(file instanceof File) || !file.size) throw new Error("Upload a CSV file.");

  const rows = parseCsv(await file.text());
  const headers = rows[0]?.map((header) => header.trim().toLowerCase()) || [];
  const dataRows = rows.slice(1);
  const errors: string[] = [];
  let imported = 0;
  const [activeCourses, activeCohorts] = await Promise.all([
    prisma.course.findMany({ where: { status: CourseStatus.ACTIVE }, select: { id: true, title: true } }),
    prisma.cohort.findMany({ where: { isActive: true }, select: { id: true, name: true } })
  ]);
  const courseByTitle = new Map(activeCourses.map((course) => [course.title.trim().toLowerCase(), course]));
  const cohortByName = new Map(activeCohorts.map((cohort) => [cohort.name.trim().toLowerCase(), cohort]));

  function cell(row: string[], names: string[], fallbackIndex: number) {
    for (const name of names) {
      const index = headers.indexOf(name);
      if (index >= 0) return row[index] || "";
    }
    return row[fallbackIndex] || "";
  }

  for (let index = 0; index < dataRows.length; index += 1) {
    const rowNumber = index + 2;
    const row = dataRows[index];
    const name = cell(row, ["full name"], 0);
    const email = cell(row, ["email"], 1).toLowerCase();
    const gender = cell(row, ["gender"], 2);
    const contactNumber = cell(row, ["contact number", "contact #s (whatsapp preferably)"], 3);
    const country = cell(row, ["country of residence"], 4);
    const city = cell(row, ["city/state/province", "city / state / province"], 5);
    const educationLevel = cell(row, ["current level of education"], 6);
    const cohortName = cell(row, ["cohort"], 7);
    const courseTitles = [
      cell(row, ["course 1", "course applied for", "which course are you applying for?"], 8),
      cell(row, ["course 2"], 9),
      cell(row, ["course 3"], 10)
    ].map((value) => value.trim()).filter(Boolean);
    const username = cell(row, ["username"], headers.includes("course 1") ? 11 : 8).toLowerCase();
    const rowErrors: string[] = [];

    if (!name || !email || !gender || !contactNumber || !country || !city || !educationLevel || !cohortName || !courseTitles.length || !username) {
      rowErrors.push("Missing required field.");
    }
    if (email && !validEmail(email)) rowErrors.push("Email format is invalid.");
    if (gender && !["male", "female", "other"].includes(gender.toLowerCase())) rowErrors.push("Gender must be Male, Female, or Other.");
    if (courseTitles.length > 3) rowErrors.push("A student can select a maximum of three courses.");
    if (new Set(courseTitles.map((course) => course.toLowerCase())).size !== courseTitles.length) {
      rowErrors.push("Student selected the same course more than once.");
    }
    const cohort = cohortByName.get(cohortName.toLowerCase());
    if (cohortName && !cohort) rowErrors.push(`Cohort "${cohortName}" does not match an active cohort.`);
    const selectedCourses = courseTitles.map((title) => courseByTitle.get(title.toLowerCase()));
    selectedCourses.forEach((course, courseIndex) => {
      if (!course) rowErrors.push(`Course ${courseIndex + 1} "${courseTitles[courseIndex]}" does not match any active course.`);
    });

    if (rowErrors.length) {
      errors.push(`Row ${rowNumber}: ${rowErrors.join(" ")}`);
      continue;
    }

    const [existing] = await Promise.all([
      prisma.user.findFirst({ where: { OR: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }] } }),
    ]);

    if (existing) {
      errors.push(`Row ${rowNumber}: Email or username already exists.`);
      continue;
    }

    await prisma.user.create({
      data: {
        userId: await nextSystemId(idPrefixes.STUDENT),
        name,
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        passwordHash: hashPassword("iHub@pass"),
        role: Role.STUDENT,
        contactNumber,
        gender,
        country,
        city,
        educationLevel,
        cohort: cohort!.name,
        cohortId: cohort!.id,
        mustChangePassword: true,
        cohortMemberships: {
          create: {
            publicId: await nextSystemId(idPrefixes.COHORT_STUDENT),
            cohortId: cohort!.id
          }
        },
        enrollments: {
          create: await Promise.all(
            selectedCourses.map(async (course) => ({
              publicId: await nextSystemId(idPrefixes.ENROLLMENT),
              courseId: course!.id,
              status: EnrollmentStatus.ACTIVE
            }))
          )
        }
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
  redirect(`/admin/students/enroll?${params.toString()}`);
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
      prisma.cohortStudent.deleteMany({ where: { studentId: { in: studentIds } } }),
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
    prisma.cohortStudent.deleteMany({ where: { studentId: id } }),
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
        publicId: await nextSystemId(idPrefixes.MANAGER_APPROVAL),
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
      data: await Promise.all(
        instructors.map(async (instructor) => ({
          publicId: await nextSystemId(idPrefixes.MANAGER_APPROVAL),
          type: ManagerApprovalType.DELETE_INSTRUCTOR,
          managerId: user.id,
          targetUserId: instructor.id,
          targetName: instructor.name,
          targetUserIdLabel: instructor.userId || instructor.username,
          reason: "Bulk instructor deletion request"
        }))
      )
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
