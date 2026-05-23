import Link from "next/link";

type InstructorCourse = {
  id: string;
  code: string;
  title: string;
  status: string;
  _count: {
    enrollments: number;
    content: number;
  };
};

function formatStatus(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function InstructorCourseList({ courses }: { courses: InstructorCourse[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Course</th>
            <th>Status</th>
            <th>Students</th>
            <th>Content</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => (
            <tr key={course.id}>
              <td>{course.code}</td>
              <td>{course.title}</td>
              <td><span className="status">{formatStatus(course.status)}</span></td>
              <td>{course._count.enrollments}</td>
              <td>{course._count.content}</td>
              <td>
                <div className="row-actions">
                  <Link className="button secondary compact" href={`/instructor/courses/${course.id}/view`}>
                    View Course
                  </Link>
                  <Link className="button compact" href={`/instructor/courses/${course.id}`}>
                    Edit
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
