import { StudentCsvTools, StudentForm } from "@/components/AdminForms";
import { AdminStudentsTable } from "@/components/AdminTables";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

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
  }>;
};

export default async function AdminStudentsPage({ searchParams }: AdminStudentsPageProps) {
  const user = await requireUser(["ADMIN", "MANAGER"]);
  const filters = (await searchParams) || {};
  const studentWhere = {
    role: "STUDENT" as const,
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search } },
            { email: { contains: filters.search } },
            { username: { contains: filters.search } }
          ]
        }
      : {}),
    ...(filters.gender ? { gender: filters.gender } : {}),
    ...(filters.country ? { country: filters.country } : {}),
    ...(filters.education ? { educationLevel: filters.education } : {}),
    ...(filters.course ? { enrollments: { some: { courseId: filters.course } } } : {})
  };
  const [students, enrolled, cohorts, attendanceTotal, attendancePresent, courses] = await Promise.all([
    prisma.user.findMany({
      where: studentWhere,
      orderBy: { name: "asc" },
      include: {
        enrollments: { include: { course: true } }
      }
    }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.course.count({ where: { status: "ACTIVE" } }),
    prisma.attendanceRecord.count(),
    prisma.attendanceRecord.count({ where: { status: "PRESENT" } }),
    prisma.course.findMany({ orderBy: { title: "asc" } })
  ]);
  const attendance = attendanceTotal
    ? `${Math.round((attendancePresent / attendanceTotal) * 100)}%`
    : "No records";

  return (
    <DashboardLayout currentPath="/admin/students" role={user.role} title="Admin students" user={user}>
      <h1 className="page-title">Students</h1>
      <StudentForm courses={courses.map((course) => ({ id: course.id, label: course.title }))} />
      <StudentCsvTools />
      {filters.totalRows ? (
        <section className="card form-grid">
          <h2>Import summary</h2>
          <p>Total rows uploaded: {filters.totalRows}</p>
          <p>Successfully imported students: {filters.imported || 0}</p>
          <p>Failed rows: {filters.failed || 0}</p>
          {filters.errors ? <p className="form-error">{filters.errors}</p> : null}
        </section>
      ) : null}
      <form className="card form-grid">
        <h2>Search and filter records</h2>
        <input name="search" placeholder="Search by name, email, or username" defaultValue={filters.search || ""} />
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
          { label: "Active cohorts", value: cohorts },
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
