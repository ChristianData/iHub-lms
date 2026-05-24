import { DashboardLayout } from "@/components/DashboardLayout";
import { UserRoleCard } from "@/components/UserManagement";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canManageRole, canViewUsers, roleOrder } from "@/lib/userRoles";

export default async function UsersPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  if (!canViewUsers(user.role)) {
    return null;
  }
  const counts = await prisma.user.groupBy({
    by: ["role"],
    _count: { role: true }
  });
  const countMap = new Map(counts.map((item) => [item.role, item._count.role]));

  return (
    <DashboardLayout currentPath="/admin/users" role={user.role} title="Users" user={user}>
      <h1 className="page-title">Users</h1>
      <section className="role-card-grid">
        {roleOrder.map((role) => (
          <UserRoleCard
            key={role}
            role={role}
            count={countMap.get(role) || 0}
            canManage={canManageRole(user.role, role)}
          />
        ))}
      </section>
    </DashboardLayout>
  );
}
