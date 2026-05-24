import { InstructorForm } from "@/components/AdminForms";
import { AdminInstructorsTable } from "@/components/AdminTables";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminInstructorsPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const [instructors, instructorCount, assignedCourses, assessments] = await Promise.all([
    prisma.user.findMany({
      where: { role: "INSTRUCTOR" },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { teachingCourses: true } }
      }
    }),
    prisma.user.count({ where: { role: "INSTRUCTOR" } }),
    prisma.course.count({ where: { instructorId: { not: null } } }),
    prisma.assessment.count()
  ]);

  return (
    <DashboardLayout
      currentPath="/admin/instructors"
      role={user.role}
      title="Admin instructors"
      user={user}
    >
      <h1 className="page-title">Instructors</h1>
      <InstructorForm />
      <Stats
        items={[
          { label: "Instructors", value: instructorCount },
          { label: "Assigned courses", value: assignedCourses },
          { label: "Assessments", value: assessments },
          { label: "Workshops", value: 0 }
        ]}
      />
      <AdminInstructorsTable instructors={instructors} currentRole={user.role as "ADMIN" | "MANAGER"} />
    </DashboardLayout>
  );
}
