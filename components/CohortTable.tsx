import { deleteCohortAction } from "@/app/admin/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import Link from "next/link";

type CohortRow = {
  id: string;
  publicId: string | null;
  name: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  courses: Array<{ course: { title: string } }>;
  _count: { students: number };
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function CohortTable({ cohorts }: { cohorts: CohortRow[] }) {
  return (
    <article className="card table-card">
      <table>
        <thead>
          <tr>
            <th>Cohort</th>
            <th>System ID</th>
            <th>Dates</th>
            <th>Courses</th>
            <th>Students</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {cohorts.map((cohort) => (
            <tr key={cohort.id}>
              <td>{cohort.name}</td>
              <td>{cohort.publicId || "Pending"}</td>
              <td>{formatDate(cohort.startDate)} - {formatDate(cohort.endDate)}</td>
              <td>{cohort.courses.length ? cohort.courses.map((item) => item.course.title).join(", ") : "No courses"}</td>
              <td>{cohort._count.students}</td>
              <td><span className="status">{cohort.isActive ? "Active" : "Inactive"}</span></td>
              <td>
                <div className="row-actions">
                  <Link className="button secondary compact" href={`/admin/cohorts/${cohort.id}/view`}>View Cohort</Link>
                  <Link className="button compact" href={`/admin/cohorts/${cohort.id}`}>Edit</Link>
                  <form action={deleteCohortAction}>
                    <input name="id" type="hidden" value={cohort.id} />
                    <ConfirmSubmitButton
                      className="button danger compact"
                      message={`Are you sure you want to delete cohort "${cohort.name}"? Students will be detached from this cohort.`}
                    >
                      Delete
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
