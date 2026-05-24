import Link from "next/link";
import { notFound } from "next/navigation";
import { approveExpenseAction, rejectExpenseAction } from "@/app/admin/finance/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PrintReportButton } from "@/components/PrintReportButton";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type ExpenseDetailProps = {
  params: Promise<{ id: string }>;
};

function totals(items: Array<{ currency: string; amount: unknown }>) {
  return items.reduce((sum, item) => {
    sum[item.currency as "LD" | "USD"] += Number(item.amount);
    return sum;
  }, { LD: 0, USD: 0 });
}

export default async function ExpenseDetailPage({ params }: ExpenseDetailProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN"]);
  const { id } = await params;
  const request = await prisma.expenseRequest.findUnique({
    where: { id },
    include: {
      requestedBy: { select: { id: true, name: true, role: true } },
      cohort: { select: { name: true } },
      items: true,
      approvals: { include: { approver: { select: { name: true, role: true } } }, orderBy: { createdAt: "asc" } }
    }
  });

  if (!request) notFound();

  const requestTotals = totals(request.items);
  const canApprove = (user.role === "ADMIN" || user.role === "SENIOR_MANAGER")
    && user.id !== request.requestedBy.id
    && request.status !== "APPROVED"
    && request.status !== "REJECTED";

  return (
    <DashboardLayout currentPath="/admin/finance/expenses" role={user.role} title="Expense Request" user={user}>
      <div className="section-heading no-print">
        <div>
          <span className="eyebrow">Expense request</span>
          <h1 className="page-title">{request.publicId || request.id.slice(0, 8)}</h1>
        </div>
        <div className="row-actions">
          <Link className="button secondary" href="/admin/finance/expenses">Back to expenses</Link>
          <PrintReportButton label="Print Request" />
        </div>
      </div>
      <section className="card detail-card print-report">
        <h1>Innovations Hub Liberia Expense Request</h1>
        <dl className="detail-list">
          <div><dt>Request ID</dt><dd>{request.publicId || request.id}</dd></div>
          <div><dt>Requested by</dt><dd>{request.requestedBy.name}</dd></div>
          <div><dt>Purpose</dt><dd>{request.purpose}</dd></div>
          <div><dt>Cohort</dt><dd>{request.cohort?.name || "N/A"}</dd></div>
          <div><dt>Status</dt><dd><span className="status">{request.status.replaceAll("_", " ")}</span></dd></div>
          <div><dt>Total LD</dt><dd>{requestTotals.LD.toLocaleString()}</dd></div>
          <div><dt>Total USD</dt><dd>{requestTotals.USD.toLocaleString()}</dd></div>
          <div><dt>Printed by</dt><dd>{user.name}</dd></div>
          <div><dt>Printed date</dt><dd>{new Date().toLocaleDateString("en")}</dd></div>
        </dl>
        <p>{request.description}</p>
        <article className="table-card">
          <table>
            <thead><tr><th>Item</th><th>Currency</th><th>Amount</th></tr></thead>
            <tbody>
              {request.items.map((item) => (
                <tr key={item.id}><td>{item.itemName}</td><td>{item.currency}</td><td>{Number(item.amount).toLocaleString()}</td></tr>
              ))}
            </tbody>
          </table>
        </article>
        <article className="table-card">
          <h2>Approval history</h2>
          <table>
            <thead><tr><th>Approver</th><th>Role</th><th>Decision</th><th>Date</th><th>Comment</th></tr></thead>
            <tbody>
              {request.approvals.map((approval) => (
                <tr key={approval.id}>
                  <td>{approval.approver.name}</td>
                  <td>{approval.approver.role}</td>
                  <td>{approval.decision}</td>
                  <td>{approval.createdAt.toLocaleString("en")}</td>
                  <td>{approval.comment || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
        {request.rejectionReason ? <p><strong>Rejection reason:</strong> {request.rejectionReason}</p> : null}
      </section>
      {canApprove ? (
        <section className="card form-grid no-print">
          <h2>Approval action</h2>
          <form action={approveExpenseAction} className="row-actions">
            <input name="requestId" type="hidden" value={request.id} />
            <input name="comment" placeholder="Approval comment" />
            <ConfirmSubmitButton className="button" message="Approve this expense request?">
              Approve
            </ConfirmSubmitButton>
          </form>
          <form action={rejectExpenseAction} className="row-actions">
            <input name="requestId" type="hidden" value={request.id} />
            <input name="reason" placeholder="Rejection reason" required />
            <ConfirmSubmitButton className="button danger" message="Reject this expense request? This will stop it from affecting finance totals.">
              Reject
            </ConfirmSubmitButton>
          </form>
        </section>
      ) : null}
    </DashboardLayout>
  );
}
