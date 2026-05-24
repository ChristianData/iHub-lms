import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseReadOnlyView } from "@/components/CourseReadOnlyView";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type CourseViewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminCourseViewPage({ params }: CourseViewPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const [course, posts] = await Promise.all([
    prisma.course.findUnique({
      where: { id },
      include: {
        instructor: { select: { name: true, email: true } },
        content: {
          orderBy: { createdAt: "desc" },
          include: { uploadedBy: { select: { name: true } } }
        },
        enrollments: {
          where: { status: { not: "DROPPED" } },
          include: { student: { select: { name: true, userId: true, email: true, cohort: true } } },
          orderBy: { student: { name: "asc" } }
        },
        assessments: { orderBy: { dueDate: "asc" } }
      }
    }),
    prisma.post.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 3
    })
  ]);

  if (!course) {
    notFound();
  }

  return (
    <DashboardLayout currentPath="/admin/courses" role={user.role} title="View course" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/admin/courses">Back to courses</Link>
      </div>
      <CourseReadOnlyView course={course} posts={posts} />
    </DashboardLayout>
  );
}
