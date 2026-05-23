import { updateCourseAction } from "@/app/admin/actions";
import type { CourseStatus } from "@prisma/client";

type InstructorOption = {
  id: string;
  name: string;
};

type CourseRecord = {
  id: string;
  code: string;
  title: string;
  description: string;
  status: CourseStatus;
  initialCoursePassword: string | null;
  allowAddRequests: boolean;
  allowDropRequests: boolean;
  instructorId: string | null;
  _count: { enrollments: number; lessons: number; assessments: number };
};

const statuses: CourseStatus[] = ["ACTIVE", "PLANNING", "COMPLETED"];

export function CourseRecordForm({
  course,
  instructors
}: {
  course: CourseRecord;
  instructors: InstructorOption[];
}) {
  return (
    <form action={updateCourseAction} className="card record-form">
      <input name="id" type="hidden" value={course.id} />
      <div className="record-header">
        <div>
          <span className="eyebrow">Course record</span>
          <h1 className="page-title">{course.title}</h1>
        </div>
        <span className="role-pill">{course.code}</span>
      </div>

      <div className="record-grid">
        <label>
          Course Code
          <input name="code" required defaultValue={course.code} />
        </label>
        <label>
          Course
          <input name="title" required defaultValue={course.title} />
        </label>
        <label>
          Instructor
          <select name="instructorId" defaultValue={course.instructorId || ""}>
            <option value="">Unassigned</option>
            {instructors.map((instructor) => (
              <option key={instructor.id} value={instructor.id}>
                {instructor.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Course status
          <select name="status" required defaultValue={course.status}>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0) + status.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          Instructor course password
          <input name="initialCoursePassword" defaultValue={course.initialCoursePassword || ""} />
        </label>
        <label className="choice-row">
          <input name="allowAddRequests" type="checkbox" defaultChecked={course.allowAddRequests} />
          Allow Add Request
        </label>
        <label className="choice-row">
          <input name="allowDropRequests" type="checkbox" defaultChecked={course.allowDropRequests} />
          Allow Drop Request
        </label>
      </div>

      <label className="course-select-block">
        Description
        <textarea name="description" required defaultValue={course.description} />
      </label>

      <div className="current-enrollments">
        <h2>Course activity</h2>
        <p>{course._count.enrollments} enrolled students</p>
        <p>{course._count.lessons} lessons</p>
        <p>{course._count.assessments} assessments</p>
      </div>

      <button className="button" type="submit">Save course record</button>
    </form>
  );
}
