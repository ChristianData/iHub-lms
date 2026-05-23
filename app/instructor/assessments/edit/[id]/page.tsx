import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AssessmentBuilder } from "@/components/AssessmentBuilder";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Props = { params: Promise<{ id: string }> };

export default async function InstructorEditDraftAssessmentPage({ params }: Props) {
  const user = await requireUser(["INSTRUCTOR"]);
  const { id } = await params;
  const [assessment, courses] = await Promise.all([
    prisma.assessment.findUnique({
      where: { id },
      include: { questions: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } } }
    }),
    prisma.course.findMany({ where: { status: "ACTIVE", instructorId: user.id }, orderBy: { title: "asc" } })
  ]);

  if (!assessment || assessment.status !== "DRAFT") notFound();
  if (assessment.createdById !== user.id) redirect("/instructor/assessments");

  const initialAssessment = {
    id: assessment.id,
    title: assessment.title,
    description: assessment.description,
    courseId: assessment.courseId,
    startDate: assessment.startDate?.toISOString() || null,
    dueDate: assessment.dueDate.toISOString(),
    status: assessment.status,
    questions: assessment.questions.map((question) => ({
      prompt: question.prompt,
      points: question.points,
      options: question.options.map((option) => ({
        text: option.text,
        isCorrect: option.isCorrect
      }))
    }))
  };

  return (
    <DashboardLayout currentPath="/instructor/assessments" role="INSTRUCTOR" title="Edit draft" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/instructor/assessments">Back to assessments</Link>
      </div>
      <AssessmentBuilder courses={courses.map((course) => ({ id: course.id, label: course.title }))} initialAssessment={initialAssessment} />
    </DashboardLayout>
  );
}
