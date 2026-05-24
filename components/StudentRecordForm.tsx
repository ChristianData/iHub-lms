import { updateStudentAction } from "@/app/admin/actions";
import type { EnrollmentStatus, PaymentStatus, UserStatus } from "@prisma/client";

type CourseOption = {
  id: string;
  title: string;
};

type CohortOption = {
  id: string;
  name: string;
  isActive: boolean;
};

type StudentRecord = {
  id: string;
  userId: string | null;
  name: string;
  contactNumber: string | null;
  gender: string | null;
  country: string | null;
  city: string | null;
  educationLevel: string | null;
  paymentStatus: PaymentStatus | null;
  email: string;
  username: string;
  status: UserStatus;
  cohort: string | null;
  cohortId: string | null;
  enrollments: Array<{
    courseId: string;
    status: EnrollmentStatus;
    course: { title: string };
  }>;
};

export function StudentRecordForm({
  student,
  courses,
  cohorts
}: {
  student: StudentRecord;
  courses: CourseOption[];
  cohorts: CohortOption[];
}) {
  const selectedCourseIds = new Set(student.enrollments.map((enrollment) => enrollment.courseId));

  return (
    <form action={updateStudentAction} className="card record-form">
      <input name="id" type="hidden" value={student.id} />

      <div className="record-header">
        <div>
          <span className="eyebrow">Student record</span>
          <h1 className="page-title">{student.name}</h1>
        </div>
        <span className="role-pill">{student.userId || student.id}</span>
      </div>

      <div className="record-grid">
        <label>
          Full Name <span className="required-mark">*</span>
          <input name="name" required defaultValue={student.name} />
        </label>
        <label>
          Contact number <span className="required-mark">*</span>
          <input name="contactNumber" required defaultValue={student.contactNumber || ""} />
        </label>
        <label>
          Gender <span className="required-mark">*</span>
          <input name="gender" required defaultValue={student.gender || ""} />
        </label>
        <label>
          Country of Residence <span className="required-mark">*</span>
          <input name="country" required defaultValue={student.country || ""} />
        </label>
        <label>
          City / State / Province <span className="required-mark">*</span>
          <input name="city" required defaultValue={student.city || ""} />
        </label>
        <label>
          Current Level of Education <span className="required-mark">*</span>
          <input name="educationLevel" required defaultValue={student.educationLevel || ""} />
        </label>
        <label>
          Payment status <span className="required-mark">*</span>
          <select name="paymentStatus" required defaultValue={student.paymentStatus || ""}>
            <option value="">Select payment status</option>
            <option value="FULL">Full</option>
            <option value="PARTIAL">Partial</option>
          </select>
        </label>
        <label>
          Email address <span className="required-mark">*</span>
          <input name="email" required type="email" defaultValue={student.email} />
        </label>
        <label>
          Username <span className="required-mark">*</span>
          <input name="username" required defaultValue={student.username} />
        </label>
        <label>
          Cohort <span className="required-mark">*</span>
          <select name="cohortId" required defaultValue={student.cohortId || ""}>
            <option value="">Select cohort</option>
            {cohorts.map((cohort) => (
              <option key={cohort.id} value={cohort.id}>
                {cohort.name}{cohort.isActive ? "" : " (Inactive)"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Account status <span className="required-mark">*</span>
          <select name="status" required defaultValue={student.status}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
        <label>
          Temporary password
          <input name="password" type="password" placeholder="Leave unchanged" />
        </label>
      </div>

      <label className="course-select-block">
        Course selection <span className="required-mark">*</span>
        <div className="course-checkboxes">
          {courses.map((course) => (
            <label className="choice-row" key={course.id}>
              <input
                defaultChecked={selectedCourseIds.has(course.id)}
                name="courseIds"
                type="checkbox"
                value={course.id}
              />
              <span>{course.title}</span>
            </label>
          ))}
        </div>
      </label>
      <p className="form-help">Select up to 3 available courses.</p>

      <div className="current-enrollments">
        <h2>Current course status</h2>
        {student.enrollments.length ? (
          student.enrollments.map((enrollment) => (
            <p key={enrollment.courseId}>
              {enrollment.course.title}: {enrollment.status.charAt(0) + enrollment.status.slice(1).toLowerCase()}
            </p>
          ))
        ) : (
          <p>No course enrollments.</p>
        )}
      </div>

      <button className="button" type="submit">Save student record</button>
    </form>
  );
}
