import Link from "next/link";
import { AssessmentBuilder } from "@/components/AssessmentBuilder";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminNewAssessmentPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const courses = await prisma.course.findMany({ where: { status: "ACTIVE" }, orderBy: { title: "asc" } });

  return (
    <DashboardLayout currentPath="/admin/assessments" role={user.role} title="New assessment" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/admin/assessments">Back to assessments</Link>
      </div>
      <AssessmentBuilder courses={courses.map((course) => ({ id: course.id, label: course.title }))} />
    </DashboardLayout>
  );
}
