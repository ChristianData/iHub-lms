import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CashInForm } from "@/components/FinanceForms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function CashInPage() {
  const user = await requireUser(["FINANCE_ADMIN"]);
  const [cohorts, courses] = await Promise.all([
    prisma.cohort.findMany({ orderBy: { name: "asc" } }),
    prisma.course.findMany({ orderBy: { title: "asc" } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/finance/cash-in" role={user.role} title="Cash In" user={user}>
      <div className="section-heading">
        <h1 className="page-title">Cash In</h1>
        <Link className="button secondary" href="/admin/finance">Back to finance</Link>
      </div>
      <CashInForm
        cohorts={cohorts.map((cohort) => ({ id: cohort.id, label: cohort.name }))}
        courses={courses.map((course) => ({ id: course.id, label: course.title }))}
      />
    </DashboardLayout>
  );
}
