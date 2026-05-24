import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ExpenseRequestForm } from "@/components/FinanceForms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function NewExpensePage() {
  const user = await requireUser(["FINANCE_ADMIN"]);
  const cohorts = await prisma.cohort.findMany({ orderBy: { name: "asc" } });

  return (
    <DashboardLayout currentPath="/admin/finance/expenses" role={user.role} title="Expense Request" user={user}>
      <div className="section-heading">
        <h1 className="page-title">Cash Out / Expense Request</h1>
        <Link className="button secondary" href="/admin/finance/expenses">Back to expenses</Link>
      </div>
      <ExpenseRequestForm userName={user.name} cohorts={cohorts.map((cohort) => ({ id: cohort.id, label: cohort.name }))} />
    </DashboardLayout>
  );
}
