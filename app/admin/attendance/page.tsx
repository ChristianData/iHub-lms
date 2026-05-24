import { AdminAttendanceCourseList } from "@/components/AdminAttendanceViews";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminAttendancePage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const [courses, activeCourses, enrolled, sessions] = await Promise.all([
    prisma.course.findMany({
      where: { status: "ACTIVE" },
      orderBy: { title: "asc" },
      include: {
        instructor: { select: { name: true } },
        _count: { select: { enrollments: { where: { status: "ACTIVE" } } } }
      }
    }),
    prisma.course.count({ where: { status: "ACTIVE" } }),
    prisma.enrollment.count({ where: { status: "ACTIVE", course: { status: "ACTIVE" } } }),
    prisma.attendanceSession.count({ where: { course: { status: "ACTIVE" } } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/attendance" role={user.role} title="Admin attendance" user={user}>
      <h1 className="page-title">Attendance</h1>
      <Stats
        items={[
          { label: "Active courses", value: activeCourses },
          { label: "Enrolled students", value: enrolled },
          { label: "Recorded sessions", value: sessions },
          { label: "View mode", value: "Read only" }
        ]}
      />
      <AdminAttendanceCourseList courses={courses} />
    </DashboardLayout>
  );
}
