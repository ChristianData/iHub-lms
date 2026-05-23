import { DashboardLayout } from "@/components/DashboardLayout";
import { CoursesTable, Stats } from "@/components/PageBlocks";
import { StudentCourseRequestSelectors } from "@/components/StudentCourseRequests";
import { getCourseRows } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function StudentCoursesPage() {
  const user = await requireUser(["STUDENT"]);
  const where = { enrollments: { some: { studentId: user.id } } };
  const [courses, active, completed, lessons, contentCourses, resourceCount, allCourses, requests] = await Promise.all([
    getCourseRows(where),
    prisma.course.count({ where: { ...where, status: "ACTIVE" } }),
    prisma.course.count({ where: { ...where, status: "COMPLETED" } }),
    prisma.lesson.count({ where: { course: where } }),
    prisma.course.findMany({
      where,
      orderBy: { code: "asc" },
      include: {
        content: {
          orderBy: { createdAt: "desc" },
          include: { uploadedBy: { select: { name: true } } }
        }
      }
    }),
    prisma.courseContent.count({ where: { course: where } }),
    prisma.course.findMany({
      where: { status: "ACTIVE" },
      orderBy: { title: "asc" },
      include: {
        enrollments: { where: { studentId: user.id } },
        instructor: { select: { name: true } }
      }
    }),
    prisma.courseRequest.findMany({
      where: { studentId: user.id },
      orderBy: { createdAt: "desc" },
      include: { course: { select: { title: true } } }
    })
  ]);
  const enrolledCourseIds = new Set(
    allCourses.filter((course) => course.enrollments.some((item) => item.status === "ACTIVE")).map((course) => course.id)
  );
  const availableCourses = allCourses.filter((course) => !enrolledCourseIds.has(course.id) && course.allowAddRequests);
  const enrolledDropCourses = allCourses.filter((course) => enrolledCourseIds.has(course.id) && course.allowDropRequests);

  return (
    <DashboardLayout currentPath="/student/courses" role="STUDENT" title="Student courses" user={user}>
      <h1 className="page-title">My courses</h1>
      <Stats
        items={[
          { label: "Active", value: active },
          { label: "Completed", value: completed },
          { label: "Lessons", value: lessons },
          { label: "Resources", value: resourceCount }
        ]}
      />
      <CoursesTable courses={courses} />
      <StudentCourseRequestSelectors availableCourses={availableCourses} enrolledCourses={enrolledDropCourses} />
      <section className="card table-card" style={{ marginTop: 18 }}>
        <h2>My add/drop requests</h2>
        <table>
          <thead><tr><th>Course</th><th>Type</th><th>Reason</th><th>Status</th></tr></thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td>{request.course.title}</td>
                <td>{request.type}</td>
                <td>{request.reason}</td>
                <td><span className="status">{request.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card record-form" style={{ marginTop: 18 }}>
        <div className="record-header">
          <div>
            <span className="eyebrow">Downloads</span>
            <h2>Course content</h2>
          </div>
        </div>
        <div className="content-list">
          {contentCourses.flatMap((course) =>
            course.content.map((item) => (
              <article className="content-row" key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <p>
                    {course.code}: {course.title} · {item.type} · Uploaded by {item.uploadedBy.name}
                  </p>
                </div>
                <a
                  className="button compact"
                  download={item.type === "PDF" ? true : undefined}
                  href={item.url}
                  target={item.type === "LINK" ? "_blank" : undefined}
                >
                  {item.type === "PDF" ? "Download" : "Open"}
                </a>
              </article>
            ))
          )}
          {resourceCount === 0 ? <p className="role-note">No downloadable content yet.</p> : null}
        </div>
      </section>
    </DashboardLayout>
  );
}
