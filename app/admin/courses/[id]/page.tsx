import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseContentManager } from "@/components/CourseContentManager";
import { CourseRecordForm } from "@/components/CourseRecordForm";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type CourseDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CourseDetailsPage({ params }: CourseDetailsPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const [course, instructors] = await Promise.all([
    prisma.course.findUnique({
      where: { id },
      include: {
        content: {
          orderBy: { createdAt: "desc" },
          include: { uploadedBy: { select: { name: true } } }
        },
        _count: { select: { enrollments: true, lessons: true, assessments: true } }
      }
    }),
    prisma.user.findMany({ where: { role: "INSTRUCTOR" }, orderBy: { name: "asc" } })
  ]);

  if (!course) {
    notFound();
  }

  return (
    <DashboardLayout currentPath="/admin/courses" role={user.role} title="Edit course" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/admin/courses">Back to courses</Link>
      </div>
      <CourseRecordForm course={course} instructors={instructors} />
      <div style={{ marginTop: 18 }}>
        <CourseContentManager content={course.content} courseId={course.id} />
      </div>
    </DashboardLayout>
  );
}
