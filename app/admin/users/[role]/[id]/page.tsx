import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { UserRoleForm } from "@/components/UserRoleForm";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { canManageRole, roleFromSlug, roleMeta } from "@/lib/userRoles";

type EditRoleUserPageProps = {
  params: Promise<{ role: string; id: string }>;
  searchParams?: Promise<{ error?: string }>;
};

export default async function EditRoleUserPage({ params, searchParams }: EditRoleUserPageProps) {
  const actor = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { role: roleSlug, id } = await params;
  const query = (await searchParams) || {};
  const role = roleFromSlug(roleSlug);
  if (!role) notFound();
  const manageable = canManageRole(actor.role, role);
  const user = await prisma.user.findFirst({ where: { id, role } });
  if (!user) notFound();
  const meta = roleMeta[role];

  if (!manageable) {
    redirect(`/admin/users/${meta.slug}`);
  }

  return (
    <DashboardLayout currentPath="/admin/users" role={actor.role} title={`Edit ${meta.label}`} user={actor}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href={`/admin/users/${meta.slug}`}>Back to {meta.label}</Link>
      </div>
      <UserRoleForm role={role} user={user} error={query.error} />
    </DashboardLayout>
  );
}
