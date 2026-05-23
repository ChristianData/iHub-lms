import { updateInstructorAction } from "@/app/admin/actions";
import type { UserStatus } from "@prisma/client";

type InstructorRecord = {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  username: string;
  focus: string | null;
  status: UserStatus;
  teachingCourses: Array<{ code: string; title: string }>;
};

export function InstructorRecordForm({ instructor }: { instructor: InstructorRecord }) {
  return (
    <form action={updateInstructorAction} className="card record-form">
      <input name="id" type="hidden" value={instructor.id} />
      <div className="record-header">
        <div>
          <span className="eyebrow">Instructor record</span>
          <h1 className="page-title">{instructor.name}</h1>
        </div>
        <span className="role-pill">{instructor.userId || instructor.username}</span>
      </div>

      <div className="record-grid">
        <label>
          Instructor Name
          <input name="name" required defaultValue={instructor.name} />
        </label>
        <label>
          Instructor User Name
          <input name="username" required defaultValue={instructor.username} />
        </label>
        <label>
          Email address
          <input name="email" required type="email" defaultValue={instructor.email} />
        </label>
        <label>
          Focus
          <input name="focus" required defaultValue={instructor.focus || ""} />
        </label>
        <label>
          Account status
          <select name="status" required defaultValue={instructor.status}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
        <label>
          Instructor Password
          <input name="password" type="password" placeholder="Leave unchanged" />
        </label>
      </div>

      <div className="current-enrollments">
        <h2>Assigned courses</h2>
        {instructor.teachingCourses.length ? (
          instructor.teachingCourses.map((course) => (
            <p key={course.code}>{course.code}: {course.title}</p>
          ))
        ) : (
          <p>No courses assigned.</p>
        )}
      </div>

      <button className="button" type="submit">Save instructor record</button>
    </form>
  );
}
