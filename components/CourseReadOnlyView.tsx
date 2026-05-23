import { CourseContentManager } from "@/components/CourseContentManager";
import { formatDate, formatStatus } from "@/lib/lms";

type CourseView = {
  id: string;
  code: string;
  title: string;
  description: string;
  status: string;
  instructor: { name: string; email: string } | null;
  content: Array<{
    id: string;
    title: string;
    type: string;
    url: string;
    fileName: string | null;
    createdAt: Date;
    uploadedBy: { name: string };
  }>;
  enrollments: Array<{
    status: string;
    student: {
      name: string;
      userId: string | null;
      email: string;
      cohort: string | null;
    };
  }>;
  assessments: Array<{
    id: string;
    title: string;
    dueDate: Date;
    status: string;
  }>;
};

type PostView = {
  id: string;
  title: string;
  excerpt: string;
  createdAt: Date;
};

export function CourseReadOnlyView({ course, posts }: { course: CourseView; posts: PostView[] }) {
  return (
    <div className="record-form">
      <section className="card record-form">
        <div className="record-header">
          <div>
            <span className="eyebrow">{course.code}</span>
            <h1 className="page-title">{course.title}</h1>
          </div>
          <span className="role-pill">{formatStatus(course.status)}</span>
        </div>
        <p>{course.description}</p>
        <div className="record-grid">
          <div>
            <strong>Instructor</strong>
            <p>{course.instructor ? `${course.instructor.name} (${course.instructor.email})` : "Unassigned"}</p>
          </div>
          <div>
            <strong>Enrolled students</strong>
            <p>{course.enrollments.length}</p>
          </div>
        </div>
      </section>

      <CourseContentManager canManage={false} content={course.content} courseId={course.id} />

      <article className="card table-card">
        <h2>Enrolled students</h2>
        <table>
          <thead>
            <tr>
              <th>UserID</th>
              <th>Student</th>
              <th>Email</th>
              <th>Cohort</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {course.enrollments.map((enrollment) => (
              <tr key={enrollment.student.email}>
                <td>{enrollment.student.userId || "Not set"}</td>
                <td>{enrollment.student.name}</td>
                <td>{enrollment.student.email}</td>
                <td>{enrollment.student.cohort || "Not set"}</td>
                <td><span className="status">{formatStatus(enrollment.status)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>

      <article className="card table-card">
        <h2>Assessments</h2>
        <table>
          <thead>
            <tr>
              <th>Assessment</th>
              <th>Due</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {course.assessments.map((assessment) => (
              <tr key={assessment.id}>
                <td>{assessment.title}</td>
                <td>{formatDate(assessment.dueDate)}</td>
                <td><span className="status">{formatStatus(assessment.status)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>

      <section className="grid">
        {posts.map((post) => (
          <article className="card" key={post.id}>
            <span className="eyebrow">{formatDate(post.createdAt)}</span>
            <h3>{post.title}</h3>
            <p>{post.excerpt}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
