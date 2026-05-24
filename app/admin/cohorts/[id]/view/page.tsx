import Link from "next/link";
import { notFound } from "next/navigation";
import { CohortStatusChart } from "@/components/CohortStatusChart";
import { CohortStudentTable } from "@/components/CohortStudentTable";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type CohortViewProps = {
  params: Promise<{ id: string }>;
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default async function ViewCohortPage({ params }: CohortViewProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const cohort = await prisma.cohort.findUnique({
    where: { id },
    include: {
      courses: { include: { course: true } },
      memberships: {
        include: {
          student: {
            include: {
              enrollments: { include: { course: true }, where: { status: "ACTIVE" } }
            }
          }
        },
        orderBy: { student: { name: "asc" } }
      }
    }
  });

  if (!cohort) {
    notFound();
  }

  const cohortCourseIds = new Set(cohort.courses.map((item) => item.courseId));
  const students = cohort.memberships.map((membership) => ({
    studentId: membership.studentId,
    userId: membership.student.userId,
    username: membership.student.username,
    name: membership.student.name,
    email: membership.student.email,
    contactNumber: membership.student.contactNumber,
    status: membership.status,
    courses: membership.student.enrollments
      .filter((enrollment) => cohortCourseIds.has(enrollment.courseId))
      .map((enrollment) => enrollment.course.title)
  }));
  const completed = students.filter((student) => student.status === "COMPLETED").length;
  const pending = students.length - completed;
  const chartRows = cohort.courses.map(({ course }) => {
    const courseStudents = cohort.memberships.filter((membership) =>
      membership.student.enrollments.some((enrollment) => enrollment.courseId === course.id)
    );
    return {
      courseId: course.id,
      courseTitle: course.title,
      total: courseStudents.length,
      completed: courseStudents.filter((membership) => membership.status === "COMPLETED").length,
      pending: courseStudents.filter((membership) => membership.status === "PENDING").length
    };
  });

  return (
    <DashboardLayout currentPath="/admin/cohorts" role={user.role} title="View cohort" user={user}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">Cohort details</span>
          <h1 className="page-title">{cohort.name}</h1>
        </div>
        <div className="row-actions">
          <Link className="button secondary" href="/admin/cohorts">Back to cohorts</Link>
          <Link className="button" href={`/admin/cohorts/${cohort.id}`}>Edit cohort</Link>
        </div>
      </div>
      <Stats
        items={[
          { label: "Courses", value: cohort.courses.length },
          { label: "Students", value: students.length },
          { label: "Completed", value: completed },
          { label: "Pending", value: pending }
        ]}
      />
      <section className="card detail-card">
        <dl className="detail-list">
          <div><dt>Start date</dt><dd>{formatDate(cohort.startDate)}</dd></div>
          <div><dt>End date</dt><dd>{formatDate(cohort.endDate)}</dd></div>
          <div><dt>Active status</dt><dd><span className="status">{cohort.isActive ? "Active" : "Inactive"}</span></dd></div>
          <div><dt>Courses</dt><dd>{cohort.courses.map((item) => item.course.title).join(", ") || "No courses"}</dd></div>
        </dl>
      </section>
      <CohortStatusChart rows={chartRows} />
      <CohortStudentTable cohortId={cohort.id} students={students} />
    </DashboardLayout>
  );
}
