import { bulkCohortStudentStatusAction } from "@/app/admin/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { SelectAllCheckbox } from "@/components/SelectAllCheckbox";
import Link from "next/link";

type CohortStudentRow = {
  studentId: string;
  userId: string | null;
  username: string;
  name: string;
  email: string;
  contactNumber: string | null;
  status: "PENDING" | "COMPLETED";
  courses: string[];
};

function statusLabel(status: "PENDING" | "COMPLETED") {
  return status === "COMPLETED" ? "C" : "P";
}

export function CohortStudentTable({ cohortId, students }: { cohortId: string; students: CohortStudentRow[] }) {
  const formId = "cohort-student-status-form";

  return (
    <article className="card table-card">
      <div className="bulk-bar">
        <form action={bulkCohortStudentStatusAction} className="bulk-form" id={formId}>
          <input name="cohortId" type="hidden" value={cohortId} />
          <select name="status" required>
            <option value="">Bulk status</option>
            <option value="PENDING">Mark Pending</option>
            <option value="COMPLETED">Mark Completed</option>
          </select>
          <ConfirmSubmitButton className="button compact" message="Apply this cohort status update to the selected students?">
            Apply
          </ConfirmSubmitButton>
        </form>
      </div>
      <table>
        <thead>
          <tr>
            <th><SelectAllCheckbox label="Select all cohort students" selector=".cohort-student-checkbox" /></th>
            <th>Student ID</th>
            <th>Student name</th>
            <th>Email</th>
            <th>Contact</th>
            <th>Courses in cohort</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.studentId}>
              <td>
                <input
                  aria-label={`Select ${student.name}`}
                  form={formId}
                  className="cohort-student-checkbox"
                  name="studentIds"
                  type="checkbox"
                  value={student.studentId}
                />
              </td>
              <td><Link href={`/students/${student.studentId}/details`}>{student.userId || student.username}</Link></td>
              <td><Link href={`/students/${student.studentId}/details`}>{student.name}</Link></td>
              <td>{student.email}</td>
              <td>{student.contactNumber || "Not set"}</td>
              <td>{student.courses.join(", ") || "No courses"}</td>
              <td>
                <span className={`status status-${student.status.toLowerCase()}`}>
                  {statusLabel(student.status)}
                </span>
              </td>
              <td><Link className="button secondary compact" href={`/students/${student.studentId}/details`}>View</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
