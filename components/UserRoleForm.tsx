import { createUserForRoleAction, updateUserForRoleAction } from "@/app/admin/users/actions";
import { roleMeta } from "@/lib/userRoles";
import type { Role, UserStatus } from "@prisma/client";

type EditableUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  contactNumber: string | null;
  country: string | null;
  city: string | null;
  focus: string | null;
  status: UserStatus;
};

export function UserRoleForm({
  role,
  user,
  error
}: {
  role: Role;
  user?: EditableUser;
  error?: string;
}) {
  const meta = roleMeta[role];
  const action = user ? updateUserForRoleAction : createUserForRoleAction;

  return (
    <form action={action} className="card record-form">
      <input name="roleSlug" type="hidden" value={meta.slug} />
      {user ? <input name="id" type="hidden" value={user.id} /> : null}
      <div className="record-header">
        <div>
          <span className="eyebrow">{meta.label}</span>
          <h1 className="page-title">{user ? user.name : `Add New ${meta.label}`}</h1>
        </div>
        <span className="role-pill">{meta.label}</span>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="record-grid">
        <label>Full name <span className="required-mark">*</span><input name="name" required defaultValue={user?.name || ""} /></label>
        <label>Email <span className="required-mark">*</span><input name="email" required type="email" defaultValue={user?.email || ""} /></label>
        <label>
          Username <span className="required-mark">*</span>
          <input name="username" required readOnly={Boolean(user)} defaultValue={user?.username || ""} />
        </label>
        <label>Contact number<input name="contactNumber" defaultValue={user?.contactNumber || ""} /></label>
        <label>Country<input name="country" defaultValue={user?.country || ""} /></label>
        <label>City / State / Province<input name="city" defaultValue={user?.city || ""} /></label>
        {role === "INSTRUCTOR" ? <label>Focus area<input name="focus" defaultValue={user?.focus || ""} /></label> : null}
        {user ? (
          <label>Status <span className="required-mark">*</span>
            <select name="status" required defaultValue={user.status}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
        ) : null}
      </div>
      {!user ? <p className="form-help">Default password will be iHub@pass and the user will be asked to change it after login.</p> : null}
      <button className="button" type="submit">{user ? "Save User" : `Add New ${meta.label}`}</button>
    </form>
  );
}
