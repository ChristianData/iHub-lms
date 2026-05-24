import { updateCohortAction } from "@/app/admin/actions";

type CourseOption = {
  id: string;
  title: string;
};

type CohortRecord = {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  courses: Array<{ courseId: string }>;
};

function toDateInput(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function CohortRecordForm({ cohort, courses }: { cohort: CohortRecord; courses: CourseOption[] }) {
  const selected = new Set(cohort.courses.map((course) => course.courseId));

  return (
    <form action={updateCohortAction} className="card record-form">
      <input name="id" type="hidden" value={cohort.id} />
      <div className="record-header">
        <div>
          <span className="eyebrow">Cohort record</span>
          <h1 className="page-title">{cohort.name}</h1>
        </div>
        <span className="role-pill">{cohort.isActive ? "Active" : "Inactive"}</span>
      </div>

      <div className="record-grid">
        <label>
          Cohort name <span className="required-mark">*</span>
          <input name="name" required defaultValue={cohort.name} />
        </label>
        <label>
          Start date <span className="required-mark">*</span>
          <input name="startDate" required type="date" defaultValue={toDateInput(cohort.startDate)} />
        </label>
        <label>
          End date <span className="required-mark">*</span>
          <input name="endDate" required type="date" defaultValue={toDateInput(cohort.endDate)} />
        </label>
        <label className="choice-row">
          <input name="isActive" type="checkbox" defaultChecked={cohort.isActive} />
          Active cohort
        </label>
      </div>

      <fieldset className="course-checkboxes">
        <legend>Courses in cohort</legend>
        {courses.map((course) => (
          <label className="choice-row" key={course.id}>
            <input
              defaultChecked={selected.has(course.id)}
              name="cohortCourseIds"
              type="checkbox"
              value={course.id}
            />
            <span>{course.title}</span>
          </label>
        ))}
      </fieldset>
      <p className="form-help">Start and end dates are for records only. Active status changes only when this checkbox is updated.</p>
      <button className="button" type="submit">Save cohort</button>
    </form>
  );
}
