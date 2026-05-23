import Link from "next/link";
import { recordAttendanceAction } from "@/app/attendance/actions";
import { formatDate, formatDateTime, formatStatus } from "@/lib/lms";

type CourseForAttendance = {
  id: string;
  code: string;
  title: string;
  enrollments: Array<{
    studentId: string;
    student: {
      id: string;
      name: string;
      userId: string | null;
    };
  }>;
};

type AttendanceRecordRow = {
  id: string;
  studentName: string;
  status: string;
  recordedAt: Date;
  recordedBy: { name: string } | null;
  student: { id: string; userId: string | null };
  session: {
    title: string;
    date: Date;
    course: {
      code: string;
      title: string;
    };
  };
};

export function AttendanceRecorder({ courses }: { courses: CourseForAttendance[] }) {
  return (
    <div className="record-form">
      {courses.map((course) => (
        <section className="card record-form" key={course.id}>
          <div className="record-header">
            <div>
              <span className="eyebrow">{course.code}</span>
              <h2>{course.title}</h2>
            </div>
            <span className="role-pill">{course.enrollments.length} students</span>
          </div>
          <form action={recordAttendanceAction} className="form-grid">
            <input name="courseId" type="hidden" value={course.id} />
            <div className="record-grid">
              <label>
                Session title
                <input name="title" placeholder="Week 1: Foundations" required />
              </label>
              <label>
                Session date
                <input name="date" required type="date" />
              </label>
            </div>
            {course.enrollments.length ? (
              <div className="attendance-list">
                {course.enrollments.map((enrollment) => (
                  <div className="attendance-row" key={enrollment.studentId}>
                    <div>
                      <strong>
                        <Link href={`/students/${enrollment.student.id}/details`}>
                          {enrollment.student.name}
                        </Link>
                      </strong>
                      <p>
                        <Link href={`/students/${enrollment.student.id}/details`}>
                          {enrollment.student.userId || enrollment.studentId}
                        </Link>
                      </p>
                    </div>
                    <div className="choice-pair">
                      <label>
                        <input
                          defaultChecked
                          name={`attendance_${enrollment.studentId}`}
                          type="radio"
                          value="PRESENT"
                        />
                        Present
                      </label>
                      <label>
                        <input name={`attendance_${enrollment.studentId}`} type="radio" value="ABSENT" />
                        Absent
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="role-note">No active students are enrolled in this course.</p>
            )}
            <button className="button" disabled={!course.enrollments.length} type="submit">
              Record attendance
            </button>
          </form>
        </section>
      ))}
    </div>
  );
}

export function AttendanceRecordsTable({ records }: { records: AttendanceRecordRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Course</th>
            <th>Session</th>
            <th>Date</th>
            <th>Student</th>
            <th>UserID</th>
            <th>Status</th>
            <th>Recorded by</th>
            <th>Timestamp</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id}>
              <td>{record.session.course.code}: {record.session.course.title}</td>
              <td>{record.session.title}</td>
              <td>{formatDate(record.session.date)}</td>
              <td><Link href={`/students/${record.student.id}/details`}>{record.studentName}</Link></td>
              <td><Link href={`/students/${record.student.id}/details`}>{record.student.userId || "Not set"}</Link></td>
              <td><span className="status">{formatStatus(record.status)}</span></td>
              <td>{record.recordedBy?.name || "System"}</td>
              <td>{formatDateTime(record.recordedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
