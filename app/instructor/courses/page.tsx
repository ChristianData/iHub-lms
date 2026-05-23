import { DashboardLayout } from "@/components/DashboardLayout";
import { InstructorCourseList } from "@/components/InstructorCourseList";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function InstructorCoursesPage() {
  const user = await requireUser(["INSTRUCTOR"]);
  const [courses, assigned, lessons, resources, upcoming] = await Promise.all([
    prisma.course.findMany({
      where: { instructorId: user.id },
      orderBy: { code: "asc" },
      include: { _count: { select: { enrollments: true, content: true } } }
    }),
    prisma.course.count({ where: { instructorId: user.id } }),
    prisma.lesson.count({ where: { course: { instructorId: user.id } } }),
    prisma.courseContent.count({ where: { course: { instructorId: user.id } } }),
    prisma.attendanceSession.count({
      where: { date: { gte: new Date() }, course: { instructorId: user.id } }
    })
  ]);

  return (
    <DashboardLayout
      currentPath="/instructor/courses"
      role="INSTRUCTOR"
      title="Instructor courses"
      user={user}
    >
      <h1 className="page-title">My courses</h1>
      <Stats
        items={[
          { label: "Assigned", value: assigned },
          { label: "Lessons", value: lessons },
          { label: "Resources", value: resources },
          { label: "Upcoming sessions", value: upcoming }
        ]}
      />
      <InstructorCourseList courses={courses} />
    </DashboardLayout>
  );
}
