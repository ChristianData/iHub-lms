import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardLayout } from "@/components/DashboardLayout";
import { formatDateTime } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Props = { params: Promise<{ id: string }> };

export default async function StudentDetailsPage({ params }: Props) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const student = await prisma.user.findFirst({
    where: { id, role: "STUDENT" },
    include: {
      enrollments: {
        include: {
          course: {
            include: {
              instructor: { select: { name: true } },
              attendance: { include: { records: { where: { studentId: id } } }, orderBy: { date: "desc" }, take: 5 },
              assessments: { include: { submissions: { where: { studentId: id } } }, orderBy: { dueDate: "desc" } }
            }
          }
        }
      }
    }
  });
  if (!student) notFound();
  return (
    <DashboardLayout currentPath="/admin/students" role={user.role} title="Student details" user={user}>
      <div className="record-header" style={{ marginBottom: 18 }}>
        <h1 className="page-title">{student.name}</h1>
        <Link className="button secondary" href="/admin/students">Back to students</Link>
      </div>
      <section className="card record-form">
        <div className="record-grid">
          <p><strong>User ID / Username</strong><br />{student.userId || "Not set"} / {student.username}</p>
          <p><strong>Email</strong><br />{student.email}</p>
          <p><strong>Contact</strong><br />{student.contactNumber || "Not set"}</p>
          <p><strong>Gender</strong><br />{student.gender || "Not set"}</p>
          <p><strong>Country</strong><br />{student.country || "Not set"}</p>
          <p><strong>City / State / Province</strong><br />{student.city || "Not set"}</p>
          <p><strong>Education</strong><br />{student.educationLevel || "Not set"}</p>
        </div>
      </section>
      <div className="record-form" style={{ marginTop: 18 }}>
        {student.enrollments.map((enrollment) => {
          const records = enrollment.course.attendance.flatMap((session) =>
            session.records.map((record) => ({ ...record, date: session.date, title: session.title }))
          );
          const present = records.filter((record) => record.status === "PRESENT").length;
          const absent = records.filter((record) => record.status === "ABSENT").length;
          const percent = records.length ? Math.round((present / records.length) * 100) : 0;
          return (
            <section className="card record-form" key={enrollment.id}>
              <h2>{enrollment.course.title}</h2>
              <p>Instructor: {enrollment.course.instructor?.name || "Unassigned"} | Status: {enrollment.status}</p>
              <p>Attendance: {present} present, {absent} absent, {percent}%</p>
              <div className="content-list">
                {records.slice(0, 3).map((record) => <p key={record.id}>{record.title}: {record.status} ({formatDateTime(record.date)})</p>)}
              </div>
              <article className="table-card">
                <table>
                  <thead><tr><th>Assessment</th><th>Score</th><th>Percentage</th><th>Submitted</th><th>Status</th></tr></thead>
                  <tbody>
                    {enrollment.course.assessments.map((assessment) => {
                      const submission = assessment.submissions[0];
                      const percentage = submission?.totalPoints ? Math.round(((submission.score || 0) / submission.totalPoints) * 100) : 0;
                      return (
                        <tr key={assessment.id}>
                          <td>{assessment.title}</td>
                          <td>{submission ? `${submission.score}/${submission.totalPoints}` : "Not completed"}</td>
                          <td>{submission ? `${percentage}%` : "0%"}</td>
                          <td>{submission?.submittedAt ? formatDateTime(submission.submittedAt) : "Not submitted"}</td>
                          <td>{submission ? "Completed" : "Not Completed"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </article>
            </section>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
