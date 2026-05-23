import Link from "next/link";
import { formatDate, formatStatus } from "@/lib/lms";

type CourseSummary = {
  id: string;
  title: string;
  code: string;
  instructor: { name: string } | null;
  _count: { enrollments: number };
};

type Session = {
  id: string;
  title: string;
  date: Date;
  records: Array<{ studentId: string; status: string }>;
};

type Enrollment = {
  studentId: string;
  student: { id: string; userId: string | null; name: string };
};

export function AdminAttendanceCourseList({ courses }: { courses: CourseSummary[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Course</th>
            <th>Instructor</th>
            <th>Enrolled students</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => (
            <tr key={course.id}>
              <td>{course.code}: {course.title}</td>
              <td>{course.instructor?.name || "Unassigned"}</td>
              <td>{course._count.enrollments}</td>
              <td>
                <Link className="button compact" href={`/admin/attendance/${course.id}`}>
                  View Attendance
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function CourseAttendanceMatrix({
  enrollments,
  sessions
}: {
  enrollments: Enrollment[];
  sessions: Session[];
}) {
  if (!sessions.length) {
    return <p className="form-error">No attendance has been recorded for this course yet.</p>;
  }

  const statusBySession = new Map(
    sessions.map((session) => [
      session.id,
      new Map(session.records.map((record) => [record.studentId, record.status]))
    ])
  );

  return (
    <div className="record-form">
      <section className="grid">
        {sessions.map((session) => {
          const present = session.records.filter((record) => record.status === "PRESENT").length;
          const absent = session.records.filter((record) => record.status === "ABSENT").length;

          return (
            <article className="card stat" key={session.id}>
              <span>{session.title || formatDate(session.date)}</span>
              <strong>{present} present</strong>
              <p>Absent: {absent}</p>
              <p>Total Enrolled: {enrollments.length}</p>
            </article>
          );
        })}
      </section>
      <article className="card table-card">
        <table>
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Student Name</th>
              {sessions.map((session) => (
                <th key={session.id}>{session.title || formatDate(session.date)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {enrollments.map((enrollment) => (
              <tr key={enrollment.studentId}>
                <td>
                  <Link href={`/students/${enrollment.student.id}/details`}>
                    {enrollment.student.userId || enrollment.studentId}
                  </Link>
                </td>
                <td>
                  <Link href={`/students/${enrollment.student.id}/details`}>
                    {enrollment.student.name}
                  </Link>
                </td>
                {sessions.map((session) => {
                  const status = statusBySession.get(session.id)?.get(enrollment.studentId);

                  return (
                    <td key={session.id}>
                      {status ? <span className="status">{formatStatus(status)}</span> : "Not recorded"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </div>
  );
}
