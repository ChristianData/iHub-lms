import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CourseContentManager } from "@/components/CourseContentManager";
import { CourseRecordForm } from "@/components/CourseRecordForm";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type InstructorCourseDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function InstructorCourseDetailsPage({ params }: InstructorCourseDetailsPageProps) {
  const user = await requireUser(["INSTRUCTOR"]);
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

  if (course.instructorId !== user.id) {
    redirect("/instructor/courses");
  }

  return (
    <DashboardLayout currentPath="/instructor/courses" role="INSTRUCTOR" title="Edit course" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/instructor/courses">Back to courses</Link>
      </div>
      <CourseRecordForm course={course} instructors={instructors} />
      <div style={{ marginTop: 18 }}>
        <CourseContentManager content={course.content} courseId={course.id} />
      </div>
    </DashboardLayout>
  );
}
