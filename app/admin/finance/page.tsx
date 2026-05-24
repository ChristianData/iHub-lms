import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import { FinanceActions, FinanceBreakdown } from "@/components/FinanceBlocks";
import { Stats } from "@/components/PageBlocks";
import { financeWhere, summarizeTransactions } from "@/lib/finance";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type FinancePageProps = {
  searchParams?: Promise<{ currency?: string; cohort?: string; course?: string; month?: string; year?: string }>;
};

export default async function FinancePage({ searchParams }: FinancePageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN"]);
  const filters = (await searchParams) || {};
  const [transactions, cohorts, courses, pendingExpenses] = await Promise.all([
    prisma.financeTransaction.findMany({
      where: financeWhere(filters),
      orderBy: { createdAt: "desc" },
      include: { cohort: true, course: true, createdBy: { select: { name: true } } }
    }),
    prisma.cohort.findMany({ orderBy: { name: "asc" } }),
    prisma.course.findMany({ orderBy: { title: "asc" } }),
    prisma.expenseRequest.count({ where: { status: { in: ["PENDING", "PARTIALLY_APPROVED"] } } })
  ]);
  const summary = summarizeTransactions(transactions);
  const netLd = summary.totalIn.LD - summary.totalOut.LD;
  const netUsd = summary.totalIn.USD - summary.totalOut.USD;
  const canRecord = user.role === "FINANCE_ADMIN";

  return (
    <DashboardLayout currentPath="/admin/finance" role={user.role} title="Finance" user={user}>
      <h1 className="page-title">Finance Dashboard</h1>
      <FinanceActions canRecord={canRecord} />
      <form className="card form-grid">
        <h2>Filters</h2>
        <select name="currency" defaultValue={filters.currency || "ALL"}>
          <option value="ALL">All currencies</option>
          <option value="LD">LD</option>
          <option value="USD">USD</option>
        </select>
        <select name="cohort" defaultValue={filters.cohort || ""}>
          <option value="">All cohorts</option>
          {cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
        </select>
        <select name="course" defaultValue={filters.course || ""}>
          <option value="">All courses</option>
          {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
        <input max="12" min="1" name="month" placeholder="Month number" type="number" defaultValue={filters.month || ""} />
        <input min="2024" name="year" placeholder="Year" type="number" defaultValue={filters.year || ""} />
        <button className="button" type="submit">Apply filters</button>
      </form>
      <Stats
        items={[
          { label: "Cash In LD", value: summary.totalIn.LD.toLocaleString() },
          { label: "Cash Out LD", value: summary.totalOut.LD.toLocaleString() },
          { label: "Net LD", value: netLd.toLocaleString() },
          { label: "Pending expenses", value: pendingExpenses }
        ]}
      />
      <Stats
        items={[
          { label: "Cash In USD", value: summary.totalIn.USD.toLocaleString() },
          { label: "Cash Out USD", value: summary.totalOut.USD.toLocaleString() },
          { label: "Net USD", value: netUsd.toLocaleString() },
          { label: "Transactions", value: transactions.length }
        ]}
      />
      <div className="split-tables">
        <FinanceBreakdown title="Income and Expense by Cohort" data={summary.byCohort} />
        <FinanceBreakdown title="Income and Expense by Month" data={summary.byMonth} />
      </div>
      <div className="split-tables">
        <FinanceBreakdown title="Income and Expense by Year" data={summary.byYear} />
        <FinanceBreakdown title="Purpose / Category Breakdown" data={summary.byPurpose} />
      </div>
      <article className="card table-card">
        <div className="section-heading">
          <h2>Recent transactions</h2>
          <Link className="button secondary compact" href="/admin/finance/expenses">Expense approvals</Link>
        </div>
        <table>
          <thead>
            <tr><th>Date</th><th>Type</th><th>Currency</th><th>Amount</th><th>Purpose</th><th>Description</th><th>Recorded by</th></tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td>{transaction.createdAt.toLocaleDateString("en")}</td>
                <td>{transaction.type === "CASH_IN" ? "Cash In" : "Cash Out"}</td>
                <td>{transaction.currency}</td>
                <td>{Number(transaction.amount).toLocaleString()}</td>
                <td>{transaction.purpose}</td>
                <td>{transaction.description}</td>
                <td>{transaction.createdBy.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </DashboardLayout>
  );
}
