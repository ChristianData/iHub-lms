import { AssessmentSummaryTable } from "@/components/AssessmentSummaryTable";
import { AssessmentTrackingPanels } from "@/components/AssessmentPanels";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function InstructorAssessmentsPage() {
  const user = await requireUser(["INSTRUCTOR"]);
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
