import { DashboardLayout } from "@/components/DashboardLayout";
import { AssessmentsTable, Stats } from "@/components/PageBlocks";
import { RecentPosts } from "@/components/RecentPosts";
import { getAssessmentRows } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminDashboardPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const [activeCourses, students, instructors, attendanceTotal, attendancePresent, assessments, posts] =
    await Promise.all([
      prisma.course.count({ where: { status: "ACTIVE" } }),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "INSTRUCTOR" } }),
      prisma.attendanceRecord.count(),
      prisma.attendanceRecord.count({ where: { status: "PRESENT" } }),
      getAssessmentRows(),
      prisma.broadcast.findMany({
        orderBy: { createdAt: "desc" },
        take: 2,
        include: { author: { select: { name: true, role: true } }, course: { select: { title: true } } }
      })
    ]);

  const attendanceRate = attendanceTotal
    ? `${Math.round((attendancePresent / attendanceTotal) * 100)}%`
    : "No records";

  return (
    <DashboardLayout
      currentPath="/admin/dashboard"
      role={user.role}
      title="Admin dashboard"
      user={user}
    >
      <h1 className="page-title">Institution overview</h1>
      <Stats
        items={[
          { label: "Active courses", value: activeCourses },
          { label: "Students", value: students },
          { label: "Instructors", value: instructors },
          { label: "Attendance", value: attendanceRate }
        ]}
      />
      <RecentPosts posts={posts} href="/admin/broadcasts" />
      <AssessmentsTable assessments={assessments} />
    </DashboardLayout>
  );
}
