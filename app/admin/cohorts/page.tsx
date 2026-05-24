import { CohortForm } from "@/components/AdminForms";
import { CohortTable } from "@/components/CohortTable";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminCohortsPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const [cohorts, courses, activeCount, studentCount] = await Promise.all([
    prisma.cohort.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: {
        courses: { include: { course: true } },
        _count: { select: { students: true } }
      }
    }),
    prisma.course.findMany({ orderBy: { title: "asc" } }),
    prisma.cohort.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: "STUDENT", cohortId: { not: null } } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/cohorts" role={user.role} title="Cohorts" user={user}>
      <h1 className="page-title">Cohorts</h1>
      <Stats
        items={[
          { label: "Total cohorts", value: cohorts.length },
          { label: "Active cohorts", value: activeCount },
          { label: "Students in cohorts", value: studentCount },
          { label: "Available courses", value: courses.length }
        ]}
      />
      <CohortForm courses={courses.map((course) => ({ id: course.id, label: course.title }))} />
      <CohortTable cohorts={cohorts} />
    </DashboardLayout>
  );
}
