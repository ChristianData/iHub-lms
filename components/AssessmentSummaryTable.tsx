import Link from "next/link";
import { deleteAssessmentAction } from "@/app/assessments/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { formatDate, formatStatus } from "@/lib/lms";

type AssessmentSummary = {
  id: string;
  publicId: string | null;
  title: string;
  status: string;
  createdAt: Date;
  dueDate: Date;
  course: {
    title: string;
    enrollments: Array<{ studentId: string }>;
  };
  createdBy: { name: string } | null;
  createdById?: string | null;
  questions: Array<{ points: number }>;
  submissions: Array<{ studentId: string }>;
};

export function AssessmentSummaryTable({
  assessments,
  newHref,
  editBaseHref,
  now
}: {
  assessments: AssessmentSummary[];
  newHref: string;
  editBaseHref: string;
  now: string;
}) {
  const currentTime = new Date(now);

  return (
    <section className="record-form">
      <div className="record-header">
        <div>
          <h2>Assessment summary</h2>
          <p>Review existing assessments before creating a new one.</p>
        </div>
        <Link className="button" href={newHref}>Start New Assessment</Link>
      </div>
      <article className="card table-card">
        <table>
          <thead>
            <tr>
              <th>Assessment</th>
              <th>System ID</th>
              <th>Course</th>
              <th>Created by</th>
              <th>Questions</th>
              <th>Total points</th>
              <th>Completed</th>
              <th>Pending</th>
              <th>Date created</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {assessments.map((assessment) => {
              const totalPoints = assessment.questions.reduce((total, question) => total + question.points, 0);
              const completed = assessment.submissions.length;
              const pending = Math.max(assessment.course.enrollments.length - completed, 0);

              const hasSubmissions = completed > 0;
              const label =
                assessment.status === "OPEN" && assessment.dueDate < currentTime
                  ? "Closed"
                  : assessment.status === "DRAFT"
                    ? "Draft"
                    : assessment.status === "OPEN"
                      ? "Published"
                      : formatStatus(assessment.status);

              return (
                <tr key={assessment.id}>
                  <td>{assessment.title}</td>
                  <td>{assessment.publicId || "Pending"}</td>
                  <td>{assessment.course.title}</td>
                  <td>{assessment.createdBy?.name || "Unknown"}</td>
                  <td>{assessment.questions.length}</td>
                  <td>{totalPoints}</td>
                  <td>{completed}</td>
                  <td>{pending}</td>
                  <td>{formatDate(assessment.createdAt)}</td>
                  <td>
                    <span className="status">{label}</span>
                  </td>
                  <td>
                    <div className="row-actions">
                      {assessment.status === "DRAFT" ? (
                        <Link className="button compact" href={`${editBaseHref}/${assessment.id}`}>
                          Edit Draft
                        </Link>
                      ) : (
                        <span className="role-note">Locked</span>
                      )}
                      <form action={deleteAssessmentAction}>
                        <input name="id" type="hidden" value={assessment.id} />
                        <ConfirmSubmitButton
                          className="button danger compact"
                          disabled={hasSubmissions}
                          message={`Are you sure you want to delete "${assessment.title}"? This action cannot be undone.`}
                        >
                          Delete
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                    {hasSubmissions ? <p className="form-help">Has submissions</p> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </article>
    </section>
  );
}
