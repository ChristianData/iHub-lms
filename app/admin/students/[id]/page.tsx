import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { StudentRecordForm } from "@/components/StudentRecordForm";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type StudentDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function StudentDetailsPage({ params }: StudentDetailsPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const [student, courses, cohorts] = await Promise.all([
    prisma.user.findFirst({
      where: { id, role: "STUDENT" },
      include: {
        enrollments: {
          include: { course: true },
          orderBy: { createdAt: "asc" }
        }
      }
    }),
    prisma.course.findMany({ orderBy: { title: "asc" } }),
    prisma.cohort.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }] })
  ]);

  if (!student) {
    notFound();
  }

  return (
    <DashboardLayout
      currentPath="/admin/students"
      role={user.role}
      title="Edit student"
      user={user}
    >
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/admin/students">Back to students</Link>
      </div>
      <StudentRecordForm cohorts={cohorts} courses={courses} student={student} />
    </DashboardLayout>
  );
}
