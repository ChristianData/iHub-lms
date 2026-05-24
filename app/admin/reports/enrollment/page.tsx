import Link from "next/link";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EnrollmentChart } from "@/components/EnrollmentChart";
import { PrintReportButton } from "@/components/PrintReportButton";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type EnrollmentReportProps = {
  searchParams?: Promise<{ type?: string; cohort?: string; course?: string }>;
};

export default async function EnrollmentReportPage({ searchParams }: EnrollmentReportProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const params = (await searchParams) || {};
  const reportType = params.type || "summary";
  const [students, courses, cohorts, enrollments] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: "STUDENT",
        ...(params.cohort ? { cohortId: params.cohort } : {}),
        ...(params.course ? { enrollments: { some: { courseId: params.course } } } : {})
      },
      orderBy: { name: "asc" },
      include: { cohortRecord: true, enrollments: { include: { course: true } } }
    }),
    prisma.course.findMany({ orderBy: { title: "asc" } }),
    prisma.cohort.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }] }),
    prisma.enrollment.findMany({
      where: {
        ...(params.course ? { courseId: params.course } : {}),
        student: {
          role: "STUDENT",
          ...(params.cohort ? { cohortId: params.cohort } : {})
        }
      },
      include: {
        course: { select: { id: true, title: true } },
        student: { select: { cohortId: true, cohort: true, cohortRecord: { select: { name: true } } } }
      }
    })
  ]);

  const chartRows = Array.from(enrollments.reduce((map, enrollment) => {
    const cohortName = enrollment.student.cohortRecord?.name || enrollment.student.cohort || "Unassigned cohort";
    const key = `${enrollment.courseId}:${enrollment.student.cohortId || cohortName}`;
    const current = map.get(key);
    if (current) {
      current.students += 1;
    } else {
      map.set(key, {
        courseId: enrollment.course.id,
        courseTitle: enrollment.course.title,
        cohortId: enrollment.student.cohortId,
        cohortName,
        students: 1
      });
    }
    return map;
  }, new Map<string, { courseId: string; courseTitle: string; cohortId: string | null; cohortName: string; students: number }>()).values());

  return (
    <DashboardLayout currentPath="/admin/students" role={user.role} title="Enrollment report" user={user}>
      <div className="section-heading no-print">
        <div>
          <span className="eyebrow">Reports</span>
          <h1 className="page-title">Enrollment Reports</h1>
        </div>
        <div className="row-actions">
          <Link className="button secondary" href="/admin/students">Back to students</Link>
          <PrintReportButton />
        </div>
      </div>
      <form className="card form-grid no-print">
        <h2>Report options</h2>
        <select name="type" defaultValue={reportType}>
          <option value="summary">Full summary report</option>
          <option value="full">Full student report</option>
        </select>
        <select name="cohort" defaultValue={params.cohort || ""}>
          <option value="">All cohorts</option>
          {cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}
        </select>
        <select name="course" defaultValue={params.course || ""}>
          <option value="">All courses</option>
          {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
        <button className="button" type="submit">Generate report</button>
      </form>
      <section className="print-report">
        <h1>iHub LMS Enrollment Report</h1>
        <Stats
          items={[
            { label: "Students", value: students.length },
            { label: "Enrollments", value: enrollments.length },
            { label: "Courses", value: courses.length },
            { label: "Cohorts", value: cohorts.length }
          ]}
        />
        {reportType === "summary" ? (
          <EnrollmentChart rows={chartRows} cohorts={cohorts} />
        ) : (
          <article className="card table-card">
            <table>
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Cohort</th>
                  <th>Courses</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>{student.userId || student.username}</td>
                    <td>{student.name}</td>
                    <td>{student.email}</td>
                    <td>{student.cohortRecord?.name || student.cohort || "Not set"}</td>
                    <td>{student.enrollments.map((enrollment) => enrollment.course.title).join(", ") || "No courses"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        )}
      </section>
    </DashboardLayout>
  );
}
