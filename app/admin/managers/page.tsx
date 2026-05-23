import { ManagerForm } from "@/components/AdminForms";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { formatDate, formatStatus } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type AdminManagersPageProps = {
  searchParams?: Promise<{ error?: string }>;
};

export default async function AdminManagersPage({ searchParams }: AdminManagersPageProps) {
  const user = await requireUser(["ADMIN"]);
  const params = (await searchParams) || {};
  const [managers, active, pendingApprovals] = await Promise.all([
    prisma.user.findMany({
      where: { role: "MANAGER" },
      orderBy: { name: "asc" }
    }),
    prisma.user.count({ where: { role: "MANAGER", status: "ACTIVE" } }),
    prisma.managerApprovalRequest.count({ where: { status: "PENDING" } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/managers" role={user.role} title="Managers" user={user}>
      <h1 className="page-title">Managers</h1>
      {params.error ? <p className="form-error">{params.error}</p> : null}
      <ManagerForm />
      <Stats
        items={[
          { label: "Managers", value: managers.length },
          { label: "Active", value: active },
          { label: "Pending approvals", value: pendingApprovals },
          { label: "Access", value: "Admin only" }
        ]}
      />
      <article className="card table-card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Email</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {managers.map((manager) => (
              <tr key={manager.id}>
                <td>{manager.name}</td>
                <td>{manager.username}</td>
                <td>{manager.email}</td>
                <td>{manager.contactNumber || "Not set"}</td>
                <td><span className="status">{formatStatus(manager.status)}</span></td>
                <td>{formatDate(manager.createdAt)}</td>
              </tr>
            ))}
            {!managers.length ? (
              <tr>
                <td colSpan={6}>No managers have been created yet.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </article>
    </DashboardLayout>
  );
}
