type StatItem = {
  label: string;
  value: string | number;
};

export type CourseRow = {
  code: string;
  title: string;
  instructor: string;
  students: number;
  status: string;
};

export type StudentRow = {
  name: string;
  course: string;
  attendance: string;
};

export type InstructorRow = {
  name: string;
  focus: string;
  courses: number;
};

export type AssessmentRow = {
  title: string;
  course: string;
  due: string;
  status: string;
};

export type BroadcastRow = {
  title: string;
  audience: string;
  status: string;
};

export type AttendanceRow = {
  session: string;
  present: number;
  absent: number;
  rate: string;
};

export function Stats({ items }: { items: StatItem[] }) {
  return (
    <div className="stats-grid">
      {items.map((item) => (
        <article className="card stat" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </article>
      ))}
    </div>
  );
}

export function CoursesTable({ courses }: { courses: CourseRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Course</th>
            <th>Instructor</th>
            <th>Students</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => (
            <tr key={course.code}>
              <td>{course.code}</td>
              <td>{course.title}</td>
              <td>{course.instructor}</td>
              <td>{course.students}</td>
              <td>
                <span className="status">{course.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function StudentsTable({ students }: { students: StudentRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Course</th>
            <th>Attendance</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={`${student.name}-${student.course}`}>
              <td>{student.name}</td>
              <td>{student.course}</td>
              <td>{student.attendance}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function InstructorsTable({ instructors }: { instructors: InstructorRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Instructor</th>
            <th>Focus</th>
            <th>Courses</th>
          </tr>
        </thead>
        <tbody>
          {instructors.map((instructor) => (
            <tr key={instructor.name}>
              <td>{instructor.name}</td>
              <td>{instructor.focus}</td>
              <td>{instructor.courses}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function AssessmentsTable({ assessments }: { assessments: AssessmentRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Assessment</th>
            <th>Course</th>
            <th>Due</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {assessments.map((assessment) => (
            <tr key={`${assessment.title}-${assessment.course}`}>
              <td>{assessment.title}</td>
              <td>{assessment.course}</td>
              <td>{assessment.due}</td>
              <td>
                <span className="status">{assessment.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function BroadcastsTable({ broadcasts }: { broadcasts: BroadcastRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Message</th>
            <th>Audience</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {broadcasts.map((broadcast) => (
            <tr key={broadcast.title}>
              <td>{broadcast.title}</td>
              <td>{broadcast.audience}</td>
              <td>
                <span className="status">{broadcast.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function AttendanceTable({ attendance }: { attendance: AttendanceRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Session</th>
            <th>Present</th>
            <th>Absent</th>
            <th>Rate</th>
          </tr>
        </thead>
        <tbody>
          {attendance.map((row) => (
            <tr key={row.session}>
              <td>{row.session}</td>
              <td>{row.present}</td>
              <td>{row.absent}</td>
              <td>{row.rate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
