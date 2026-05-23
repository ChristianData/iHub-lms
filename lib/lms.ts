import { prisma } from "@/lib/prisma";

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

export function formatStatus(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function getCourseRows(where = {}) {
  const courses = await prisma.course.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      instructor: true,
      _count: { select: { enrollments: true } }
    }
  });

  return courses.map((course) => ({
    code: course.code,
    title: course.title,
    instructor: course.instructor?.name || "Unassigned",
    students: course._count.enrollments,
    status: formatStatus(course.status)
  }));
}

export async function getAssessmentRows(where = {}) {
  const assessments = await prisma.assessment.findMany({
    where,
    orderBy: { dueDate: "asc" },
    include: { course: true }
  });

  return assessments.map((assessment) => ({
    title: assessment.title,
    course: assessment.course.title,
    due: formatDate(assessment.dueDate),
    status: formatStatus(assessment.status)
  }));
}

export async function getBroadcastRows() {
  const broadcasts = await prisma.broadcast.findMany({
    orderBy: { createdAt: "desc" }
  });

  return broadcasts.map((broadcast) => ({
    title: broadcast.title,
    audience: broadcast.audience,
    status: formatStatus(broadcast.status)
  }));
}

export async function getInstructorRows() {
  const instructors = await prisma.user.findMany({
    where: { role: "INSTRUCTOR" },
    orderBy: { name: "asc" },
    include: { _count: { select: { teachingCourses: true } } }
  });

  return instructors.map((instructor) => ({
    name: instructor.name,
    focus: instructor.focus || "Instruction",
    courses: instructor._count.teachingCourses
  }));
}

export async function getStudentRows(where = {}) {
  const students = await prisma.user.findMany({
    where: { role: "STUDENT", ...where },
    orderBy: { name: "asc" },
    include: {
      enrollments: { include: { course: true } },
      attendance: true
    }
  });

  return students.flatMap((student) => {
    const present = student.attendance.filter((record) => record.status === "PRESENT").length;
    const total = student.attendance.length;
    const attendance = total ? `${Math.round((present / total) * 100)}%` : "No records";

    if (!student.enrollments.length) {
      return [{ name: student.name, course: "Not enrolled", attendance }];
    }

    return student.enrollments.map((enrollment) => ({
      name: student.name,
      course: enrollment.course.title,
      attendance
    }));
  });
}

export async function getAttendanceRows(where = {}) {
  const sessions = await prisma.attendanceSession.findMany({
    where,
    orderBy: { date: "desc" },
    include: { records: true, course: true }
  });

  return sessions.map((session) => {
    const present = session.records.filter((record) => record.status === "PRESENT").length;
    const absent = session.records.filter((record) => record.status === "ABSENT").length;
    const total = session.records.length;

    return {
      session: `${session.course.code}: ${session.title}`,
      present,
      absent,
      rate: total ? `${Math.round((present / total) * 100)}%` : "No records"
    };
  });
}
