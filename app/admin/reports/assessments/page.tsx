import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import { PrintReportButton } from "@/components/PrintReportButton";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type AssessmentReportProps = {
  searchParams?: Promise<{ type?: string; course?: string }>;
};

export default async function AssessmentReportPage({ searchParams }: AssessmentReportProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const params = (await searchParams) || {};
  const reportType = params.type || "summary";
  const [courses, assessments, submissions] = await Promise.all([
    prisma.course.findMany({ orderBy: { title: "asc" } }),
    prisma.assessment.findMany({
      where: params.course ? { courseId: params.course } : {},
      orderBy: { createdAt: "desc" },
      include: {
        course: true,
        questions: true,
        submissions: true
      }
    }),
    prisma.submission.findMany({
      where: {
        ...(params.course ? { assessment: { courseId: params.course } } : {}),
        submittedAt: { not: null }
      },
      include: { assessment: { include: { course: true } }, student: true },
      orderBy: { submittedAt: "desc" }
    })
  ]);
  const totalPossible = submissions.reduce((sum, submission) => sum + (submission.totalPoints || 0), 0);
  const totalScored = submissions.reduce((sum, submission) => sum + (submission.score || 0), 0);
  const average = totalPossible ? `${Math.round((totalScored / totalPossible) * 100)}%` : "No submissions";

  return (
    <DashboardLayout currentPath="/admin/assessments" role={user.role} title="Assessment report" user={user}>
      <div className="section-heading no-print">
        <div>
          <span className="eyebrow">Reports</span>
          <h1 className="page-title">Assessment Reports</h1>
        </div>
        <div className="row-actions">
          <Link className="button secondary" href="/admin/assessments">Back to assessments</Link>
          <PrintReportButton />
        </div>
      </div>
      <form className="card form-grid no-print">
        <h2>Report options</h2>
        <select name="type" defaultValue={reportType}>
          <option value="summary">Full summary report</option>
          <option value="full">Full assessment report</option>
        </select>
        <select name="course" defaultValue={params.course || ""}>
          <option value="">All courses</option>
          {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
        <button className="button" type="submit">Generate report</button>
      </form>
      <section className="print-report">
        <h1>iHub LMS Assessment Report</h1>
        <Stats
          items={[
            { label: "Assessments", value: assessments.length },
            { label: "Submissions", value: submissions.length },
            { label: "Average score", value: average },
            { label: "Courses", value: courses.length }
          ]}
        />
        {reportType === "summary" ? (
          <article className="card table-card">
            <table>
              <thead>
                <tr>
                  <th>Assessment</th>
                  <th>Course</th>
                  <th>Questions</th>
                  <th>Submissions</th>
                  <th>Average</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {assessments.map((assessment) => {
                  const total = assessment.submissions.reduce((sum, submission) => sum + (submission.totalPoints || 0), 0);
                  const scored = assessment.submissions.reduce((sum, submission) => sum + (submission.score || 0), 0);
                  return (
                    <tr key={assessment.id}>
                      <td>{assessment.title}</td>
                      <td>{assessment.course.title}</td>
                      <td>{assessment.questions.length}</td>
                      <td>{assessment.submissions.length}</td>
                      <td>{total ? `${Math.round((scored / total) * 100)}%` : "No submissions"}</td>
                      <td>{assessment.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </article>
        ) : (
          <article className="card table-card">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Student</th>
                  <th>Assessment</th>
                  <th>Course</th>
                  <th>Score</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((submission) => (
                  <tr key={submission.id}>
                    <td>{submission.student.userId || submission.student.username}</td>
                    <td>{submission.student.name}</td>
                    <td>{submission.assessment.title}</td>
                    <td>{submission.assessment.course.title}</td>
                    <td>{submission.score || 0}/{submission.totalPoints || 0}</td>
                    <td>{submission.submittedAt?.toLocaleDateString("en") || "Not submitted"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        )}
      </section>
    </DashboardLayout>
  );
}
