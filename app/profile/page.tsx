import { changePasswordAction, updateProfileAction } from "@/app/profile/actions";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const sessionUser = await requireUser();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: sessionUser.id } });

  return (
    <DashboardLayout currentPath="/profile" role={user.role} title="My Profile" user={user}>
      <h1 className="page-title">My Profile</h1>
      <div className="record-form">
        <form action={updateProfileAction} className="card record-form">
          <div className="record-header">
            <div>
              <span className="eyebrow">{user.role}</span>
              <h2>{user.name}</h2>
              <p>Username: <strong>{user.username}</strong></p>
            </div>
            {user.profilePicture ? (
              <div
                aria-label="Profile picture"
                className="profile-photo"
                role="img"
                style={{ backgroundImage: `url(${user.profilePicture})` }}
              />
            ) : (
              <div className="profile-photo placeholder">{user.name.slice(0, 1)}</div>
            )}
          </div>
          <div className="record-grid">
            <label>Full Name<input name="name" required defaultValue={user.name} /></label>
            <label>Email<input name="email" required type="email" defaultValue={user.email} /></label>
            <label>Username<input disabled value={user.username} /></label>
            <label>Contact Number<input name="contactNumber" defaultValue={user.contactNumber || ""} /></label>
            <label>Country<input name="country" defaultValue={user.country || ""} /></label>
            <label>City / State / Province<input name="city" defaultValue={user.city || ""} /></label>
            {user.role === "STUDENT" ? (
              <>
                <label>Gender<input name="gender" defaultValue={user.gender || ""} /></label>
                <label>Current Level of Education<input name="educationLevel" defaultValue={user.educationLevel || ""} /></label>
              </>
            ) : null}
          </div>
          {user.role === "INSTRUCTOR" ? (
            <label className="course-select-block">Bio/About<textarea name="bio" defaultValue={user.bio || ""} /></label>
          ) : null}
          <label className="course-select-block">Profile Picture<input accept="image/png,image/jpeg,image/webp" name="profilePicture" type="file" /></label>
          <button className="button" type="submit">Save Changes</button>
        </form>
        <form action={changePasswordAction} className="card form-grid">
          <h2>Change Password</h2>
          <input name="currentPassword" placeholder="Current password" required type="password" />
          <input name="newPassword" placeholder="New password" required type="password" />
          <input name="confirmPassword" placeholder="Confirm new password" required type="password" />
          <button className="button" type="submit">Update password</button>
        </form>
      </div>
    </DashboardLayout>
  );
}
