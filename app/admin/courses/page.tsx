import { CourseForm } from "@/components/AdminForms";
import { AdminCoursesTable } from "@/components/AdminTables";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminCoursesPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const [courses, active, planning, completed, contentItems, instructors] = await Promise.all([
    prisma.course.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        instructor: true,
        _count: { select: { enrollments: true } }
      }
    }),
    prisma.course.count({ where: { status: "ACTIVE" } }),
    prisma.course.count({ where: { status: "PLANNING" } }),
    prisma.course.count({ where: { status: "COMPLETED" } }),
    prisma.lesson.count(),
    prisma.user.findMany({ where: { role: "INSTRUCTOR" }, orderBy: { name: "asc" } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/courses" role={user.role} title="Admin courses" user={user}>
      <h1 className="page-title">Courses</h1>
      <CourseForm instructors={instructors.map((item) => ({ id: item.id, label: item.name }))} />
      <Stats
        items={[
          { label: "Active", value: active },
          { label: "Planning", value: planning },
          { label: "Completed", value: completed },
          { label: "Content items", value: contentItems }
        ]}
      />
      <AdminCoursesTable
        courses={courses}
      />
    </DashboardLayout>
  );
}
