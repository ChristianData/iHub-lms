import { DashboardLayout } from "@/components/DashboardLayout";
import { AssessmentsTable, Stats } from "@/components/PageBlocks";
import { RecentPosts } from "@/components/RecentPosts";
import { unreadBroadcastCount } from "@/lib/broadcasts";
import { getAssessmentRows } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { Role } from "@prisma/client";

export default async function StudentDashboardPage() {
  const user = await requireUser(["STUDENT"]);
  const courseFilter = { enrollments: { some: { studentId: user.id } } };
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: user.id, status: "ACTIVE" },
    select: { courseId: true }
  });
  const courseIds = enrollments.map((enrollment) => enrollment.courseId);
  const [courses, attendanceTotal, attendancePresent, dueSoon, completed, assessments, posts, unread] =
    await Promise.all([
      prisma.enrollment.count({ where: { studentId: user.id } }),
      prisma.attendanceRecord.count({ where: { studentId: user.id } }),
      prisma.attendanceRecord.count({ where: { studentId: user.id, status: "PRESENT" } }),
      prisma.assessment.count({ where: { course: courseFilter, status: "OPEN", dueDate: { gte: new Date() } } }),
      prisma.submission.count({ where: { studentId: user.id, status: "SUBMITTED" } }),
      getAssessmentRows({ course: courseFilter }),
      prisma.broadcast.findMany({
        where: {
          OR: [
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, courseId: null },
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, audience: "All users" },
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, audience: "Students" },
            { courseId: { in: courseIds } }
          ]
        },
        orderBy: { createdAt: "desc" },
        take: 2,
        include: { author: { select: { name: true, role: true } }, course: { select: { title: true } } }
      }),
      unreadBroadcastCount(user)
    ]);
  const attendance = attendanceTotal
    ? `${Math.round((attendancePresent / attendanceTotal) * 100)}%`
    : "No records";

  return (
    <DashboardLayout
      currentPath="/student/dashboard"
      role="STUDENT"
      title="Student dashboard"
      user={user}
      unreadCount={unread}
    >
      <h1 className="page-title">Learning overview</h1>
      <Stats
        items={[
          { label: "Enrolled courses", value: courses },
          { label: "Attendance", value: attendance },
          { label: "Due soon", value: dueSoon },
          { label: "Submitted tasks", value: completed }
        ]}
      />
      <RecentPosts posts={posts} href="/student/broadcasts" />
      <AssessmentsTable assessments={assessments} />
    </DashboardLayout>
  );
}
