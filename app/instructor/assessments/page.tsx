import { AssessmentSummaryTable } from "@/components/AssessmentSummaryTable";
import { AssessmentTrackingPanels } from "@/components/AssessmentPanels";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { uploadAssessmentCsvAction } from "@/app/assessments/actions";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import Link from "next/link";

type InstructorAssessmentsPageProps = {
  searchParams?: Promise<{ error?: string; success?: string }>;
};

export default async function InstructorAssessmentsPage({ searchParams }: InstructorAssessmentsPageProps) {
  const user = await requireUser(["INSTRUCTOR"]);
  const params = (await searchParams) || {};
  const now = new Date().toISOString();
  const where = { course: { instructorId: user.id } };
  const [open, drafts, submitted, assessments] = await Promise.all([
    prisma.assessment.count({ where: { status: "OPEN", ...where } }),
    prisma.assessment.count({ where: { status: "DRAFT", ...where } }),
    prisma.submission.count({ where: { assessment: where, status: "GRADED" } }),
    prisma.assessment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { name: true } },
        questions: { select: { points: true } },
        course: {
          include: {
            enrollments: {
              where: { status: "ACTIVE" },
              select: { studentId: true, student: { select: { name: true, userId: true } } },
              orderBy: { student: { name: "asc" } }
            }
          }
        },
        submissions: {
          where: { status: "GRADED" },
          include: { student: { select: { name: true, userId: true } } },
          orderBy: { submittedAt: "desc" }
        }
      }
    })
  ]);

  return (
    <DashboardLayout currentPath="/instructor/assessments" role="INSTRUCTOR" title="Instructor assessments" user={user}>
      <h1 className="page-title">Assessments</h1>
      <Stats
        items={[
          { label: "Published", value: open },
          { label: "Drafts", value: drafts },
          { label: "Completed", value: submitted },
          { label: "Assessments", value: assessments.length }
        ]}
      />
      {params.error ? <p className="form-error">{params.error}</p> : null}
      {params.success ? <p className="form-success">{params.success}</p> : null}
      <article className="card form-grid">
        <h2>Assessment CSV import</h2>
        <p className="form-help">Download the template, keep one question per row, then upload the completed CSV.</p>
        <div className="row-actions">
          <Link className="button secondary" href="/admin/assessments/template.csv">Download Assessment CSV Template</Link>
        </div>
        <form action={uploadAssessmentCsvAction} className="row-actions">
          <input accept=".csv,text/csv" name="assessmentCsv" required type="file" />
          <button className="button" type="submit">Upload Assessment CSV</button>
        </form>
      </article>
      <AssessmentSummaryTable
        assessments={assessments}
        editBaseHref="/instructor/assessments/edit"
        newHref="/instructor/assessments/new"
        now={now}
      />
      <div style={{ marginTop: 22 }}>
        <AssessmentTrackingPanels assessments={assessments} />
      </div>
    </DashboardLayout>
  );
}
