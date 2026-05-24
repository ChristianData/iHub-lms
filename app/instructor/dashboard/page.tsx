import { DashboardLayout } from "@/components/DashboardLayout";
import { CoursesTable, Stats } from "@/components/PageBlocks";
import { RecentPosts } from "@/components/RecentPosts";
import { unreadBroadcastCount } from "@/lib/broadcasts";
import { getCourseRows } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { Role } from "@prisma/client";

export default async function InstructorDashboardPage() {
  const user = await requireUser(["INSTRUCTOR"]);
  const [courses, courseCount, students, attendanceTotal, attendancePresent, toGrade, posts, unread] =
    await Promise.all([
      getCourseRows({ instructorId: user.id }),
      prisma.course.count({ where: { instructorId: user.id } }),
      prisma.enrollment.count({ where: { course: { instructorId: user.id } } }),
      prisma.attendanceRecord.count({ where: { session: { course: { instructorId: user.id } } } }),
      prisma.attendanceRecord.count({
        where: { status: "PRESENT", session: { course: { instructorId: user.id } } }
      }),
      prisma.submission.count({
        where: { status: "SUBMITTED", assessment: { course: { instructorId: user.id } } }
      }),
      prisma.broadcast.findMany({
        where: {
          OR: [
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, courseId: null },
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, audience: "All users" },
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, audience: "Instructors" },
            { course: { instructorId: user.id } }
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
      currentPath="/instructor/dashboard"
      role="INSTRUCTOR"
      title="Instructor dashboard"
      user={user}
      unreadCount={unread}
    >
      <h1 className="page-title">Teaching overview</h1>
      <Stats
        items={[
          { label: "My courses", value: courseCount },
          { label: "Students", value: students },
          { label: "Attendance", value: attendance },
          { label: "To grade", value: toGrade }
        ]}
      />
      <RecentPosts posts={posts} href="/instructor/broadcasts" />
      <CoursesTable courses={courses} />
    </DashboardLayout>
  );
}
