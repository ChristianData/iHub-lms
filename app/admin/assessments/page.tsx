import { AssessmentSummaryTable } from "@/components/AssessmentSummaryTable";
import { AssessmentTrackingPanels } from "@/components/AssessmentPanels";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { uploadAssessmentCsvAction } from "@/app/assessments/actions";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import Link from "next/link";

type AdminAssessmentsPageProps = {
  searchParams?: Promise<{ error?: string; success?: string }>;
};

export default async function AdminAssessmentsPage({ searchParams }: AdminAssessmentsPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const params = (await searchParams) || {};
  const now = new Date().toISOString();
  const [open, drafts, submitted, assessments] = await Promise.all([
    prisma.assessment.count({ where: { status: "OPEN" } }),
    prisma.assessment.count({ where: { status: "DRAFT" } }),
    prisma.submission.count({ where: { status: "GRADED" } }),
    prisma.assessment.findMany({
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
    <DashboardLayout currentPath="/admin/assessments" role={user.role} title="Admin assessments" user={user}>
      <div className="section-heading">
        <h1 className="page-title">Assessments</h1>
        <Link className="button secondary" href="/admin/reports/assessments">Assessment Reports</Link>
      </div>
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
        editBaseHref="/admin/assessments/edit"
        newHref="/admin/assessments/new"
        now={now}
      />
      <div style={{ marginTop: 22 }}>
        <AssessmentTrackingPanels assessments={assessments} />
      </div>
    </DashboardLayout>
  );
}
