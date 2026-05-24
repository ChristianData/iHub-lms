import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseAttendanceMatrix } from "@/components/AdminAttendanceViews";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type CourseAttendancePageProps = {
  params: Promise<{ courseId: string }>;
};

export default async function AdminCourseAttendancePage({ params }: CourseAttendancePageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { courseId } = await params;
  const course = await prisma.course.findFirst({
    where: { id: courseId, status: "ACTIVE" },
    include: {
      instructor: { select: { name: true } },
      enrollments: {
        where: { status: "ACTIVE" },
        include: { student: { select: { id: true, userId: true, name: true } } },
        orderBy: { student: { name: "asc" } }
      },
      attendance: {
        orderBy: { date: "desc" },
        take: 3,
        include: { records: true }
      }
    }
  });

  if (!course) {
    notFound();
  }

  const sessions = [...course.attendance].reverse();

  return (
    <DashboardLayout currentPath="/admin/attendance" role={user.role} title="Course attendance" user={user}>
      <div className="record-header" style={{ marginBottom: 18 }}>
        <div>
          <span className="eyebrow">{course.code}</span>
          <h1 className="page-title">{course.title}</h1>
          <p>Instructor: {course.instructor?.name || "Unassigned"}</p>
        </div>
        <Link className="button secondary" href="/admin/attendance">Back to attendance</Link>
      </div>
      <CourseAttendanceMatrix enrollments={course.enrollments} sessions={sessions} />
    </DashboardLayout>
  );
}
