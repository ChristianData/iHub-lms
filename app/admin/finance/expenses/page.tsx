import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

function requestTotals(items: Array<{ currency: string; amount: unknown }>) {
  return items.reduce((totals, item) => {
    totals[item.currency as "LD" | "USD"] += Number(item.amount);
    return totals;
  }, { LD: 0, USD: 0 });
}

export default async function ExpensesPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN"]);
  const requests = await prisma.expenseRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      requestedBy: { select: { name: true } },
      cohort: { select: { name: true } },
      items: true,
      approvals: true
    }
  });

  return (
    <DashboardLayout currentPath="/admin/finance/expenses" role={user.role} title="Expenses" user={user}>
      <div className="section-heading">
        <h1 className="page-title">Expense Requests</h1>
        <div className="row-actions">
          {user.role === "FINANCE_ADMIN" ? <Link className="button" href="/admin/finance/expenses/new">New Expense Request</Link> : null}
          <Link className="button secondary" href="/admin/finance">Back to finance</Link>
        </div>
      </div>
      <Stats
        items={[
          { label: "Requests", value: requests.length },
          { label: "Pending", value: requests.filter((request) => request.status === "PENDING").length },
          { label: "Partially Approved", value: requests.filter((request) => request.status === "PARTIALLY_APPROVED").length },
          { label: "Approved", value: requests.filter((request) => request.status === "APPROVED").length }
        ]}
      />
      <article className="card table-card">
        <table>
          <thead>
            <tr><th>ID</th><th>Requested by</th><th>Purpose</th><th>Cohort</th><th>Total LD</th><th>Total USD</th><th>Status</th><th>Approvals</th><th>Action</th></tr>
          </thead>
          <tbody>
            {requests.map((request) => {
              const totals = requestTotals(request.items);
              return (
                <tr key={request.id}>
                  <td>{request.publicId || request.id.slice(0, 8)}</td>
                  <td>{request.requestedBy.name}</td>
                  <td>{request.purpose}</td>
                  <td>{request.cohort?.name || "N/A"}</td>
                  <td>{totals.LD.toLocaleString()}</td>
                  <td>{totals.USD.toLocaleString()}</td>
                  <td><span className="status">{request.status.replaceAll("_", " ")}</span></td>
                  <td>{request.approvals.length}</td>
                  <td><Link className="button compact" href={`/admin/finance/expenses/${request.id}`}>View</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </article>
    </DashboardLayout>
  );
}
