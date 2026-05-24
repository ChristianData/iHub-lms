import Link from "next/link";
import { deleteUserForRoleAction } from "@/app/admin/users/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { roleMeta } from "@/lib/userRoles";
import type { Role, UserStatus } from "@prisma/client";

type UserRow = {
  id: string;
  userId: string | null;
  name: string;
  username: string;
  email: string;
  contactNumber: string | null;
  status: UserStatus;
  createdAt: Date;
};

export function UserRoleCard({
  role,
  count,
  canManage
}: {
  role: Role;
  count: number;
  canManage: boolean;
}) {
  const meta = roleMeta[role];
  return (
    <article className="card role-card">
      <div>
        <span className="eyebrow">{count} users</span>
        <h2>{meta.label}</h2>
      </div>
      <p>{meta.description}</p>
      <Link className="button secondary" href={`/admin/users/${meta.slug}`}>
        {canManage ? "View / Manage" : "View"}
      </Link>
    </article>
  );
}

export function UsersTable({ role, users, canManage }: { role: Role; users: UserRow[]; canManage: boolean }) {
  const slug = roleMeta[role].slug;

  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Full name</th>
            <th>System ID</th>
            <th>Username</th>
            <th>Email</th>
            <th>Contact</th>
            <th>Status</th>
            <th>Date created</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.userId || "Pending"}</td>
              <td>{user.username}</td>
              <td>{user.email}</td>
              <td>{user.contactNumber || "Not set"}</td>
              <td><span className="status">{user.status}</span></td>
              <td>{user.createdAt.toLocaleDateString("en")}</td>
              <td>
                <div className="row-actions">
                  <Link className="button secondary compact" href={`/admin/users/${slug}/${user.id}`}>View</Link>
                  {canManage ? <Link className="button compact" href={`/admin/users/${slug}/${user.id}`}>Edit</Link> : null}
                  {canManage ? (
                    <form action={deleteUserForRoleAction}>
                      <input name="roleSlug" type="hidden" value={slug} />
                      <input name="id" type="hidden" value={user.id} />
                      <ConfirmSubmitButton
                        className="button danger compact"
                        message={`Are you sure you want to delete ${user.name}? This action cannot be undone.`}
                      >
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
          {!users.length ? <tr><td colSpan={8}>No users found for this role.</td></tr> : null}
        </tbody>
      </table>
    </article>
  );
}
