import { reviewManagerApprovalAction } from "@/app/admin/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { formatDateTime, formatStatus } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ManagerApprovalsPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const isAdmin = user.role === "ADMIN";
  const where = isAdmin ? {} : { managerId: user.id };
  const [requests, pending, approved, rejected] = await Promise.all([
    prisma.managerApprovalRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        manager: { select: { name: true } },
        reviewedBy: { select: { name: true } }
      }
    }),
    prisma.managerApprovalRequest.count({ where: { ...where, status: "PENDING" } }),
    prisma.managerApprovalRequest.count({ where: { ...where, status: "APPROVED" } }),
    prisma.managerApprovalRequest.count({ where: { ...where, status: "REJECTED" } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/manager-approvals" role={user.role} title="Manager approvals" user={user}>
      <h1 className="page-title">Manager Approvals</h1>
      <Stats
        items={[
          { label: "Pending", value: pending },
          { label: "Approved", value: approved },
          { label: "Rejected", value: rejected },
          { label: "Total", value: requests.length }
        ]}
      />
      <article className="card table-card">
        <table>
          <thead>
            <tr>
              <th>Manager</th>
              <th>Request</th>
              <th>Instructor</th>
              <th>Instructor ID</th>
              <th>Reason</th>
              <th>Date requested</th>
              <th>Status</th>
              <th>Reviewed by</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td>{request.manager.name}</td>
                <td>{formatStatus(request.type)}</td>
                <td>{request.targetName}</td>
                <td>{request.targetUserIdLabel || request.targetUserId || "Not set"}</td>
                <td>{request.reason || "No comment"}</td>
                <td>{formatDateTime(request.createdAt)}</td>
                <td><span className="status">{formatStatus(request.status)}</span></td>
                <td>{request.reviewedBy?.name || "Not reviewed"}</td>
                <td>
                  {isAdmin && request.status === "PENDING" ? (
                    <div className="row-actions">
                      <form action={reviewManagerApprovalAction}>
                        <input name="id" type="hidden" value={request.id} />
                        <ConfirmSubmitButton
                          className="button compact"
                          message={`Approve instructor deletion for "${request.targetName}"? This will delete the instructor account.`}
                          name="decision"
                          value="APPROVED"
                        >
                          Approve
                        </ConfirmSubmitButton>
                      </form>
                      <form action={reviewManagerApprovalAction}>
                        <input name="id" type="hidden" value={request.id} />
                        <ConfirmSubmitButton
                          className="button danger compact"
                          message={`Reject instructor deletion request for "${request.targetName}"?`}
                          name="decision"
                          value="REJECTED"
                        >
                          Reject
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  ) : (
                    "No action"
                  )}
                </td>
              </tr>
            ))}
            {!requests.length ? (
              <tr>
                <td colSpan={9}>No manager approval requests yet.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </article>
    </DashboardLayout>
  );
}

