import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { InstructorRecordForm } from "@/components/InstructorRecordForm";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type InstructorDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function InstructorDetailsPage({ params }: InstructorDetailsPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const instructor = await prisma.user.findFirst({
    where: { id, role: "INSTRUCTOR" },
    include: {
      teachingCourses: {
        orderBy: { code: "asc" },
        select: { code: true, title: true }
      }
    }
  });

  if (!instructor) {
    notFound();
  }

  return (
    <DashboardLayout currentPath="/admin/instructors" role={user.role} title="Edit instructor" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/admin/instructors">Back to instructors</Link>
      </div>
      <InstructorRecordForm instructor={instructor} />
    </DashboardLayout>
  );
}
