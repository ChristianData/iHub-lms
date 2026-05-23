import {
  bulkCourseAction,
  bulkInstructorAction,
  bulkStudentAction,
  deleteCourseAction,
  deleteInstructorAction,
  deleteStudentAction,
} from "@/app/admin/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import Link from "next/link";
import type { CourseStatus, EnrollmentStatus, PaymentStatus, UserStatus } from "@prisma/client";

type Option = {
  id: string;
  label: string;
};

type AdminCourse = {
  id: string;
  code: string;
  title: string;
  description: string;
  status: CourseStatus;
  initialCoursePassword: string | null;
  instructorId: string | null;
  instructor: { name: string } | null;
  _count: { enrollments: number };
};

type AdminUser = {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  username: string;
  status: UserStatus;
  contactNumber: string | null;
  paymentStatus: PaymentStatus | null;
  cohort: string | null;
  focus: string | null;
};

type AdminStudent = AdminUser & {
  enrollments: Array<{ courseId: string; status: EnrollmentStatus; course: { title: string } }>;
};

type AdminInstructor = AdminUser & {
  _count: { teachingCourses: number };
};

const userStatuses: UserStatus[] = ["ACTIVE", "INACTIVE"];

function formatStatus(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function AdminCoursesTable({
  courses
}: {
  courses: AdminCourse[];
}) {
  const bulkFormId = "bulk-course-action";

  return (
    <article className="card table-card">
      <div className="bulk-bar">
        <form action={bulkCourseAction} className="bulk-form" id={bulkFormId}>
          <select name="bulkAction" required>
            <option value="">Bulk action</option>
            <option value="delete">Delete selected</option>
          </select>
          <ConfirmSubmitButton className="button compact" message="Apply the selected bulk action? Delete actions cannot be undone.">
            Apply
          </ConfirmSubmitButton>
        </form>
      </div>
      <table>
        <thead>
          <tr>
            <th>Select</th>
            <th>Course Code</th>
            <th>Course</th>
            <th>Instructor</th>
            <th>Password</th>
            <th>Status</th>
            <th>Students</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => (
            <tr key={course.id}>
              <td>
                <input
                  aria-label={`Select ${course.title}`}
                  form={bulkFormId}
                  name="courseIds"
                  type="checkbox"
                  value={course.id}
                />
              </td>
              <td>{course.code}</td>
              <td>{course.title}</td>
              <td>{course.instructor?.name || "Unassigned"}</td>
              <td>{course.initialCoursePassword || "Not set"}</td>
              <td>
                <span className="status">{formatStatus(course.status)}</span>
              </td>
              <td>{course._count.enrollments}</td>
              <td>
                <div className="row-actions">
                  <Link className="button secondary compact" href={`/admin/courses/${course.id}/view`}>
                    View Course
                  </Link>
                  <Link className="button compact" href={`/admin/courses/${course.id}`}>
                    Edit
                  </Link>
                  <form action={deleteCourseAction}>
                    <input name="id" type="hidden" value={course.id} />
                    <ConfirmSubmitButton
                      className="button danger compact"
                      message={`Are you sure you want to delete "${course.title}"? This action cannot be undone.`}
                    >
                      Delete
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function AdminStudentsTable({
  students
}: {
  students: AdminStudent[];
}) {
  const bulkFormId = "bulk-student-action";

  return (
    <article className="card table-card">
      <div className="bulk-bar">
        <form action={bulkStudentAction} className="bulk-form" id={bulkFormId}>
          <select name="bulkAction" required>
            <option value="">Bulk action</option>
            <option value="drop">Drop from class</option>
            <option value="complete">Mark completed</option>
            <option value="delete">Delete records</option>
          </select>
          <ConfirmSubmitButton className="button compact" message="Apply the selected bulk action? Delete actions cannot be undone.">
            Apply
          </ConfirmSubmitButton>
        </form>
      </div>
      <table>
        <thead>
          <tr>
            <th>Select</th>
            <th>UserID</th>
            <th>Full Name</th>
            <th>Contact</th>
            <th>Payment</th>
            <th>Email</th>
            <th>Courses</th>
            <th>Cohort</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => {
            const hasCompleted = student.enrollments.some((enrollment) => enrollment.status === "COMPLETED");
            const hasDropped = student.enrollments.some((enrollment) => enrollment.status === "DROPPED");
            const status = hasCompleted ? "Completed" : hasDropped ? "Dropped" : formatStatus(student.status);

            return (
              <tr key={student.id}>
                <td>
                  <input
                    aria-label={`Select ${student.name}`}
                    form={bulkFormId}
                    name="studentIds"
                    type="checkbox"
                    value={student.id}
                  />
                </td>
                <td><Link href={`/students/${student.id}/details`}>{student.userId || student.id}</Link></td>
                <td><Link href={`/students/${student.id}/details`}>{student.name}</Link></td>
                <td>{student.contactNumber || "Not set"}</td>
                <td>{student.paymentStatus ? formatStatus(student.paymentStatus) : "Not set"}</td>
                <td>{student.email}</td>
                <td>
                  {student.enrollments.length
                    ? student.enrollments
                        .map((enrollment) => `${enrollment.course.title} (${formatStatus(enrollment.status)})`)
                        .join(", ")
                    : "No courses"}
                </td>
                <td>{student.cohort || "Not set"}</td>
                <td><span className="status">{status}</span></td>
                <td>
                  <div className="row-actions">
                    <Link className="button compact" href={`/admin/students/${student.id}`}>
                      Edit
                    </Link>
                    <form action={deleteStudentAction}>
                      <input name="id" type="hidden" value={student.id} />
                      <ConfirmSubmitButton
                        className="button danger compact"
                        message={`Are you sure you want to delete "${student.name}"? This action cannot be undone.`}
                      >
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </article>
  );
}

export function AdminInstructorsTable({
  instructors,
  currentRole = "ADMIN"
}: {
  instructors: AdminInstructor[];
  currentRole?: "ADMIN" | "MANAGER";
}) {
  const bulkFormId = "bulk-instructor-action";
  const managerMode = currentRole === "MANAGER";

  return (
    <article className="card table-card">
      <div className="bulk-bar">
        <form action={bulkInstructorAction} className="bulk-form" id={bulkFormId}>
          <select name="bulkAction" required>
            <option value="">Bulk action</option>
            <option value="delete">{managerMode ? "Request instructor deletion" : "Delete selected"}</option>
          </select>
          <ConfirmSubmitButton
            className="button compact"
            message={
              managerMode
                ? "This instructor deletion requires Admin approval. Do you want to submit this request?"
                : "Apply the selected bulk action? Delete actions cannot be undone."
            }
          >
            Apply
          </ConfirmSubmitButton>
        </form>
      </div>
      <table>
        <thead>
          <tr>
            <th>Select</th>
            <th>UserID</th>
            <th>Instructor</th>
            <th>Username</th>
            <th>Email</th>
            <th>Focus</th>
            <th>Status</th>
            <th>Courses</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {instructors.map((instructor) => (
            <tr key={instructor.id}>
              <td>
                <input
                  aria-label={`Select ${instructor.name}`}
                  form={bulkFormId}
                  name="instructorIds"
                  type="checkbox"
                  value={instructor.id}
                />
              </td>
              <td>{instructor.userId || instructor.id}</td>
              <td>{instructor.name}</td>
              <td>{instructor.username}</td>
              <td>{instructor.email}</td>
              <td>{instructor.focus || "Instruction"}</td>
              <td>
                <span className="status">{formatStatus(instructor.status)}</span>
              </td>
              <td>{instructor._count.teachingCourses}</td>
              <td>
                <div className="row-actions">
                  <Link className="button compact" href={`/admin/instructors/${instructor.id}`}>
                    Edit
                  </Link>
                  <form action={deleteInstructorAction}>
                    <input name="id" type="hidden" value={instructor.id} />
                    {managerMode ? (
                      <input
                        className="compact-input"
                        name="reason"
                        placeholder="Reason/comment"
                      />
                    ) : null}
                    <ConfirmSubmitButton
                      className="button danger compact"
                      message={
                        managerMode
                          ? "This instructor deletion requires Admin approval. Do you want to submit this request?"
                          : `Are you sure you want to delete "${instructor.name}"? This action cannot be undone.`
                      }
                    >
                      {managerMode ? "Request Delete" : "Delete"}
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
