import Link from "next/link";
import { StudentCsvTools, StudentForm } from "@/components/AdminForms";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type StudentEnrollPageProps = {
  searchParams?: Promise<{
    totalRows?: string;
    imported?: string;
    failed?: string;
    errors?: string;
    error?: string;
  }>;
};

export default async function EnrollStudentPage({ searchParams }: StudentEnrollPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const params = (await searchParams) || {};
  const [courses, cohorts] = await Promise.all([
    prisma.course.findMany({ where: { status: "ACTIVE" }, orderBy: { title: "asc" } }),
    prisma.cohort.findMany({ where: { isActive: true }, orderBy: { name: "asc" } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/students" role={user.role} title="Enroll student" user={user}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">Student enrollment</span>
          <h1 className="page-title">Enroll New Student</h1>
        </div>
        <Link className="button secondary" href="/admin/students">Back to students</Link>
      </div>
      {params.error ? <p className="form-error">{params.error}</p> : null}
      {!cohorts.length ? (
        <section className="card form-grid">
          <h2>No active cohorts</h2>
          <p className="form-help">Create or activate a cohort before enrolling students.</p>
          <Link className="button" href="/admin/cohorts">Manage cohorts</Link>
        </section>
      ) : (
        <StudentForm
          cohorts={cohorts.map((cohort) => ({ id: cohort.id, label: cohort.name }))}
          courses={courses.map((course) => ({ id: course.id, label: course.title }))}
        />
      )}
      <StudentCsvTools />
      {params.totalRows ? (
        <section className="card form-grid">
          <h2>Import summary</h2>
          <p>Total rows uploaded: {params.totalRows}</p>
          <p>Successfully imported students: {params.imported || 0}</p>
          <p>Failed rows: {params.failed || 0}</p>
          {params.errors ? <p className="form-error">{params.errors}</p> : null}
        </section>
      ) : null}
    </DashboardLayout>
  );
}
