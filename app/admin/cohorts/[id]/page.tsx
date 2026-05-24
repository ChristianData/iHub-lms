import Link from "next/link";
import { notFound } from "next/navigation";
import { CohortRecordForm } from "@/components/CohortRecordForm";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type CohortPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCohortPage({ params }: CohortPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const [cohort, courses] = await Promise.all([
    prisma.cohort.findUnique({
      where: { id },
      include: { courses: true }
    }),
    prisma.course.findMany({ orderBy: { title: "asc" } })
  ]);

  if (!cohort) {
    notFound();
  }

  return (
    <DashboardLayout currentPath="/admin/cohorts" role={user.role} title="Edit cohort" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/admin/cohorts">Back to cohorts</Link>
      </div>
      <CohortRecordForm cohort={cohort} courses={courses} />
    </DashboardLayout>
  );
}
