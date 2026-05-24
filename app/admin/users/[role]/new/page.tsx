import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { UserRoleForm } from "@/components/UserRoleForm";
import { requireUser } from "@/lib/session";
import { canManageRole, roleFromSlug, roleMeta } from "@/lib/userRoles";

type NewRoleUserPageProps = {
  params: Promise<{ role: string }>;
  searchParams?: Promise<{ error?: string }>;
};

export default async function NewRoleUserPage({ params, searchParams }: NewRoleUserPageProps) {
  const actor = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { role: roleSlug } = await params;
  const query = (await searchParams) || {};
  const role = roleFromSlug(roleSlug);
  if (!role) notFound();
  if (!canManageRole(actor.role, role)) redirect("/admin/users");
  const meta = roleMeta[role];

  return (
    <DashboardLayout currentPath="/admin/users" role={actor.role} title={`Add ${meta.label}`} user={actor}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href={`/admin/users/${meta.slug}`}>Back to {meta.label}</Link>
      </div>
      <UserRoleForm role={role} error={query.error} />
    </DashboardLayout>
  );
}
