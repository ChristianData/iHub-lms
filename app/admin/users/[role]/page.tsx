import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { UsersTable } from "@/components/UserManagement";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canManageRole, roleFromSlug, roleMeta } from "@/lib/userRoles";

type RoleUsersPageProps = {
  params: Promise<{ role: string }>;
  searchParams?: Promise<{ search?: string; status?: string; sort?: string }>;
};

export default async function RoleUsersPage({ params, searchParams }: RoleUsersPageProps) {
  const actor = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { role: roleSlug } = await params;
  const filters = (await searchParams) || {};
  const role = roleFromSlug(roleSlug);
  if (!role) notFound();
  const meta = roleMeta[role];
  const manageable = canManageRole(actor.role, role);
  const users = await prisma.user.findMany({
    where: {
      role,
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: "insensitive" } },
              { username: { contains: filters.search, mode: "insensitive" } },
              { email: { contains: filters.search, mode: "insensitive" } },
              { userId: { contains: filters.search, mode: "insensitive" } }
            ]
          }
        : {}),
      ...(filters.status ? { status: filters.status as "ACTIVE" | "INACTIVE" } : {})
    },
    orderBy: filters.sort === "created" ? { createdAt: "desc" } : { name: "asc" }
  });

  return (
    <DashboardLayout currentPath="/admin/users" role={actor.role} title={`${meta.label} users`} user={actor}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">User role</span>
          <h1 className="page-title">{meta.label}</h1>
        </div>
        <div className="row-actions">
          <Link className="button secondary" href="/admin/users">Back to Users</Link>
          {manageable ? <Link className="button" href={`/admin/users/${meta.slug}/new`}>Add New {meta.label}</Link> : null}
        </div>
      </div>
      <Stats items={[{ label: "Total users", value: users.length }, { label: "Role", value: meta.label }, { label: "Access", value: manageable ? "Manage" : "View only" }, { label: "Active", value: users.filter((item) => item.status === "ACTIVE").length }]} />
      <form className="card form-grid">
        <h2>Search and filter</h2>
        <input name="search" placeholder="Search name, username, email, or ID" defaultValue={filters.search || ""} />
        <select name="status" defaultValue={filters.status || ""}>
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <select name="sort" defaultValue={filters.sort || ""}>
          <option value="">Sort by name</option>
          <option value="created">Newest first</option>
        </select>
        <button className="button" type="submit">Apply</button>
      </form>
      <UsersTable role={role} users={users} canManage={manageable} />
    </DashboardLayout>
  );
}
