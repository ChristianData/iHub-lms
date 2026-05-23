import Link from "next/link";
import { submitAssessmentAction } from "@/app/assessments/actions";
import { formatDate, formatDateTime, formatStatus } from "@/lib/lms";

type AssessmentTracking = {
  id: string;
  title: string;
  dueDate: Date;
  status: string;
  course: {
    title: string;
    code: string;
    enrollments: Array<{
      studentId: string;
      student: {
        name: string;
        userId: string | null;
      };
    }>;
  };
  submissions: Array<{
    id: string;
    studentId: string;
    studentName: string | null;
    studentUserId: string | null;
    score: number | null;
    totalPoints: number | null;
    submittedAt: Date | null;
    student: {
      name: string;
      userId: string | null;
    };
  }>;
};

type StudentAssessment = {
  id: string;
  title: string;
  description: string;
  dueDate: Date;
  status: string;
  course: {
    code: string;
    title: string;
  };
  questions: Array<{
    id: string;
    prompt: string;
    points: number;
    options: Array<{
      id: string;
      text: string;
    }>;
  }>;
  submissions: Array<{
    score: number | null;
    totalPoints: number | null;
    submittedAt: Date | null;
  }>;
};

export function AssessmentTrackingPanels({ assessments }: { assessments: AssessmentTracking[] }) {
  return (
    <div className="record-form">
      {assessments.map((assessment) => {
        const submittedStudentIds = new Set(assessment.submissions.map((submission) => submission.studentId));
        const pending = assessment.course.enrollments.filter(
          (enrollment) => !submittedStudentIds.has(enrollment.studentId)
        );

        return (
          <section className="card record-form" key={assessment.id}>
            <div className="record-header">
              <div>
                <span className="eyebrow">{assessment.course.code}</span>
                <h2>{assessment.title}</h2>
                <p>{assessment.course.title} - Due {formatDate(assessment.dueDate)}</p>
              </div>
              <span className="role-pill">{formatStatus(assessment.status)}</span>
            </div>
            <div className="record-grid">
              <div>
                <strong>Completed</strong>
                <p>{assessment.submissions.length}</p>
              </div>
              <div>
                <strong>Not completed</strong>
                <p>{pending.length}</p>
              </div>
            </div>
            <div className="split-tables">
              <article className="table-card">
                <h3>Completed</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>UserID</th>
                      <th>Score</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessment.submissions.map((submission) => (
                      <tr key={submission.id}>
                        <td>{submission.studentName || submission.student.name}</td>
                        <td>{submission.studentUserId || submission.student.userId || "Not set"}</td>
                        <td>{submission.score ?? 0}/{submission.totalPoints ?? 0}</td>
                        <td>{submission.submittedAt ? formatDateTime(submission.submittedAt) : "Not set"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
              <article className="table-card">
                <h3>Not completed</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>UserID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pending.map((enrollment) => (
                      <tr key={enrollment.studentId}>
                        <td>{enrollment.student.name}</td>
                        <td>{enrollment.student.userId || "Not set"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function StudentAssessmentPanels({ assessments }: { assessments: StudentAssessment[] }) {
  return (
    <div className="record-form">
      {assessments.map((assessment) => {
        const submission = assessment.submissions[0];

        return (
          <section className="card record-form" key={assessment.id}>
            <div className="record-header">
              <div>
                <span className="eyebrow">{assessment.course.code}</span>
                <h2>{assessment.title}</h2>
                <p>{assessment.course.title} - Due {formatDate(assessment.dueDate)}</p>
              </div>
              {submission ? (
                <span className="role-pill">Score {submission.score ?? 0}/{submission.totalPoints ?? 0}</span>
              ) : (
                <span className="role-pill">{formatStatus(assessment.status)}</span>
              )}
            </div>
            <p>{assessment.description}</p>
            {submission ? (
              <p className="role-note">
                Completed {submission.submittedAt ? formatDateTime(submission.submittedAt) : "recently"}.
              </p>
            ) : (
              <form action={submitAssessmentAction} className="form-grid">
                <input name="assessmentId" type="hidden" value={assessment.id} />
                {assessment.questions.map((question, index) => (
                  <fieldset className="builder-block" key={question.id}>
                    <legend>Question {index + 1} - {question.points} points</legend>
                    <p>{question.prompt}</p>
                    <div className="option-grid">
                      {question.options.map((option) => (
                        <label className="choice-row" key={option.id}>
                          <input name={`question_${question.id}`} required type="radio" value={option.id} />
                          <span>{option.text}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <button className="button" type="submit">Submit assessment</button>
              </form>
            )}
          </section>
        );
      })}
      <div style={{ marginTop: 18 }}>
        <Link className="button secondary" href="/student/dashboard">Back to dashboard</Link>
      </div>
    </div>
  );
}
