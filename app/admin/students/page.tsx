import { AdminStudentsTable } from "@/components/AdminTables";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EnrollmentChart } from "@/components/EnrollmentChart";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import Link from "next/link";

type AdminStudentsPageProps = {
  searchParams?: Promise<{
    search?: string;
    course?: string;
    gender?: string;
    country?: string;
    education?: string;
    totalRows?: string;
    imported?: string;
    failed?: string;
    errors?: string;
    error?: string;
  }>;
};

export default async function AdminStudentsPage({ searchParams }: AdminStudentsPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const filters = (await searchParams) || {};
  const studentWhere = {
    role: "STUDENT" as const,
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search } },
            { email: { contains: filters.search } },
            { username: { contains: filters.search } },
            { userId: { contains: filters.search } }
          ]
        }
      : {}),
    ...(filters.gender ? { gender: filters.gender } : {}),
    ...(filters.country ? { country: filters.country } : {}),
    ...(filters.education ? { educationLevel: filters.education } : {}),
    ...(filters.course ? { enrollments: { some: { courseId: filters.course } } } : {})
  };
  const [students, enrolled, cohorts, activeCohorts, attendanceTotal, attendancePresent, courses, enrollments] = await Promise.all([
    prisma.user.findMany({
      where: studentWhere,
      orderBy: { name: "asc" },
      include: {
        enrollments: { include: { course: true } }
      }
    }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.cohort.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }] }),
    prisma.cohort.count({ where: { isActive: true } }),
    prisma.attendanceRecord.count(),
    prisma.attendanceRecord.count({ where: { status: "PRESENT" } }),
    prisma.course.findMany({ orderBy: { title: "asc" } }),
    prisma.enrollment.findMany({
      where: { status: "ACTIVE" },
      include: {
        course: { select: { id: true, title: true } },
        student: { select: { cohortId: true, cohort: true, cohortRecord: { select: { name: true } } } }
      }
    })
  ]);
  const attendance = attendanceTotal
    ? `${Math.round((attendancePresent / attendanceTotal) * 100)}%`
    : "No records";

  const chartMap = new Map<string, {
    courseId: string;
    courseTitle: string;
    cohortId: string | null;
    cohortName: string;
    students: number;
  }>();
  enrollments.forEach((enrollment) => {
    const cohortName = enrollment.student.cohortRecord?.name || enrollment.student.cohort || "Unassigned cohort";
    const key = `${enrollment.courseId}:${enrollment.student.cohortId || cohortName}`;
    const current = chartMap.get(key);
    if (current) {
      current.students += 1;
    } else {
      chartMap.set(key, {
        courseId: enrollment.course.id,
        courseTitle: enrollment.course.title,
        cohortId: enrollment.student.cohortId,
        cohortName,
        students: 1
      });
    }
  });

  return (
    <DashboardLayout currentPath="/admin/students" role={user.role} title="Admin students" user={user}>
      <h1 className="page-title">Students</h1>
      {filters.error ? <p className="form-error">{filters.error}</p> : null}
      <EnrollmentChart rows={Array.from(chartMap.values())} cohorts={cohorts} />
      <div className="action-strip">
        <Link className="button" href="/admin/students/enroll">Enroll New Student</Link>
        <Link className="button secondary" href="/admin/reports/enrollment">Enrollment Reports</Link>
      </div>
      <form className="card form-grid">
        <h2>Search and filter records</h2>
        <input name="search" placeholder="Search by name, email, username, or ID" defaultValue={filters.search || ""} />
        <select name="course" defaultValue={filters.course || ""}>
          <option value="">All courses</option>
          {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
        <input name="gender" placeholder="Gender" defaultValue={filters.gender || ""} />
        <input name="country" placeholder="Country" defaultValue={filters.country || ""} />
        <input name="education" placeholder="Education level" defaultValue={filters.education || ""} />
        <button className="button" type="submit">Apply filters</button>
      </form>
      <Stats
        items={[
          { label: "Enrolled", value: enrolled },
          { label: "Active cohorts", value: activeCohorts },
          { label: "Average attendance", value: attendance },
          { label: "At risk", value: 0 }
        ]}
      />
      <AdminStudentsTable
        students={students}
      />
    </DashboardLayout>
  );
}
