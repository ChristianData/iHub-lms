import { StudentAssessmentPanels } from "@/components/AssessmentPanels";
import { DashboardLayout } from "@/components/DashboardLayout";
import { AssessmentsTable, Stats } from "@/components/PageBlocks";
import { getAssessmentRows } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import type { Prisma } from "@prisma/client";

export default async function StudentAssessmentsPage() {
  const user = await requireUser(["STUDENT"]);
  const courseFilter = {
    enrollments: { some: { studentId: user.id, status: "ACTIVE" } }
  } satisfies Prisma.CourseWhereInput;
  const [assessments, dueSoon, submitted, graded, submissions, openAssessments] = await Promise.all([
    getAssessmentRows({ course: courseFilter }),
    prisma.assessment.count({ where: { course: courseFilter, status: "OPEN", dueDate: { gte: new Date() } } }),
    prisma.submission.count({ where: { studentId: user.id, status: "GRADED" } }),
    prisma.submission.count({ where: { studentId: user.id, status: "GRADED" } }),
    prisma.submission.findMany({ where: { studentId: user.id, status: "GRADED" } }),
    prisma.assessment.findMany({
      where: { course: courseFilter, status: "OPEN", dueDate: { gte: new Date() } },
      include: {
        course: true,
        questions: {
          orderBy: { order: "asc" },
          include: { options: { orderBy: { order: "asc" }, select: { id: true, text: true } } }
        },
        submissions: {
          where: { studentId: user.id, status: "GRADED" },
          select: { score: true, totalPoints: true, submittedAt: true }
        }
      },
      orderBy: { dueDate: "asc" }
    })
  ]);
  const totalScore = submissions.reduce((total, submission) => total + (submission.score || 0), 0);
  const totalPossible = submissions.reduce((total, submission) => total + (submission.totalPoints || 0), 0);
  const averageScore = totalPossible ? `${Math.round((totalScore / totalPossible) * 100)}%` : "Pending";

  return (
    <DashboardLayout
      currentPath="/student/assessments"
      role="STUDENT"
      title="Student assessments"
      user={user}
    >
      <h1 className="page-title">My assessments</h1>
      <Stats
        items={[
          { label: "Due soon", value: dueSoon },
          { label: "Submitted", value: submitted },
          { label: "Graded", value: graded },
          { label: "Average score", value: averageScore }
        ]}
      />
      <StudentAssessmentPanels assessments={openAssessments} />
      <div style={{ marginTop: 22 }}>
        <AssessmentsTable assessments={assessments} />
      </div>
    </DashboardLayout>
  );
}
