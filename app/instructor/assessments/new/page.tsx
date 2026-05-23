import Link from "next/link";
import { AssessmentBuilder } from "@/components/AssessmentBuilder";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function InstructorNewAssessmentPage() {
  const user = await requireUser(["INSTRUCTOR"]);
  const courses = await prisma.course.findMany({
    where: { status: "ACTIVE", instructorId: user.id },
    orderBy: { title: "asc" }
  });

  return (
    <DashboardLayout currentPath="/instructor/assessments" role="INSTRUCTOR" title="New assessment" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/instructor/assessments">Back to assessments</Link>
      </div>
      <AssessmentBuilder courses={courses.map((course) => ({ id: course.id, label: course.title }))} />
    </DashboardLayout>
  );
}
