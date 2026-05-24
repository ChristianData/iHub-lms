import {
  createBroadcastAction,
  createCourseAction,
  createCohortAction,
  createInstructorAction,
  createManagerAction,
  createStudentAction,
  bulkUploadStudentsAction
} from "@/app/admin/actions";
import { createAssessmentAction } from "@/app/assessments/actions";

type Option = {
  id: string;
  label: string;
};

function RequiredMark() {
  return <span className="required-mark" aria-label="required">*</span>;
}

export function CourseForm({ instructors }: { instructors: Option[] }) {
  return (
    <form action={createCourseAction} className="card form-grid">
      <h2>Create course</h2>
      <label>Course code <RequiredMark /><input name="code" placeholder="WEB-201" required /></label>
      <label>Course title <RequiredMark /><input name="title" placeholder="Course title" required /></label>
      <input name="initialCoursePassword" placeholder="Instructor course password" />
      <label className="choice-row"><input name="allowAddRequests" type="checkbox" defaultChecked /> Allow Add Request</label>
      <label className="choice-row"><input name="allowDropRequests" type="checkbox" defaultChecked /> Allow Drop Request</label>
      <select name="instructorId">
        <option value="">Unassigned instructor</option>
        {instructors.map((instructor) => (
          <option key={instructor.id} value={instructor.id}>
            {instructor.label}
          </option>
        ))}
      </select>
      <label className="full-span">Description <RequiredMark /><textarea name="description" placeholder="Course description" required /></label>
      <button className="button" type="submit">Create course</button>
    </form>
  );
}

export function CohortForm({ courses }: { courses: Option[] }) {
  return (
    <form action={createCohortAction} className="card form-grid">
      <h2>Create cohort</h2>
      <label>Cohort name <RequiredMark /><input name="name" placeholder="NPC1" required /></label>
      <label>Start date <RequiredMark /><input name="startDate" required type="date" /></label>
      <label>End date <RequiredMark /><input name="endDate" required type="date" /></label>
      <label className="choice-row"><input name="isActive" type="checkbox" defaultChecked /> Active cohort</label>
      <fieldset className="course-checkboxes full-span">
        <legend>Courses in cohort</legend>
        {courses.map((course) => (
          <label className="choice-row" key={course.id}>
            <input name="cohortCourseIds" type="checkbox" value={course.id} />
            <span>{course.label}</span>
          </label>
        ))}
      </fieldset>
      <p className="form-help full-span">Active status is controlled only by this checkbox, not by start or end dates.</p>
      <button className="button" type="submit">Create cohort</button>
    </form>
  );
}

export function InstructorForm() {
  return (
    <form action={createInstructorAction} className="card form-grid">
      <h2>Add instructor</h2>
      <label>Full name <RequiredMark /><input name="name" placeholder="Full name" required /></label>
      <label>Email <RequiredMark /><input name="email" placeholder="Email" required type="email" /></label>
      <label>Username <RequiredMark /><input name="username" placeholder="Username" required /></label>
      <label>Focus area <RequiredMark /><input name="focus" placeholder="Focus area" required /></label>
      <input name="password" placeholder="Temporary password" type="password" />
      <button className="button" type="submit">Add instructor</button>
    </form>
  );
}

export function ManagerForm() {
  return (
    <form action={createManagerAction} className="card form-grid">
      <h2>Add manager</h2>
      <label>Full name <RequiredMark /><input name="name" placeholder="Full name" required /></label>
      <label>Email <RequiredMark /><input name="email" placeholder="Email" required type="email" /></label>
      <label>Username <RequiredMark /><input name="username" placeholder="Username" required /></label>
      <input name="contactNumber" placeholder="Contact number" />
      <input name="country" placeholder="Country" />
      <input name="city" placeholder="City / State / Province" />
      <input name="password" placeholder="Temporary password" type="password" />
      <button className="button" type="submit">Add manager</button>
    </form>
  );
}

export function StudentForm({ courses, cohorts }: { courses: Option[]; cohorts: Option[] }) {
  return (
    <form action={createStudentAction} className="card form-grid">
      <h2>Add student</h2>
      <label>Full name <RequiredMark /><input name="name" placeholder="Full name" required /></label>
      <label>Contact number / WhatsApp <RequiredMark /><input name="contactNumber" placeholder="Contact number" required /></label>
      <label>Email <RequiredMark /><input name="email" placeholder="Email" required type="email" /></label>
      <label>Gender <RequiredMark /><input name="gender" placeholder="Gender" required /></label>
      <label>Country of Residence <RequiredMark /><input name="country" placeholder="Country of Residence" required /></label>
      <label>City / State / Province <RequiredMark /><input name="city" placeholder="City / State / Province" required /></label>
      <label>Current Level of Education <RequiredMark /><input name="educationLevel" placeholder="Current Level of Education" required /></label>
      <label>Username <RequiredMark /><input name="username" placeholder="Username" required /></label>
      <label>Payment status <RequiredMark />
        <select name="paymentStatus" required>
          <option value="">Payment status</option>
          <option value="FULL">Full</option>
          <option value="PARTIAL">Partial</option>
        </select>
      </label>
      <label>Cohort <RequiredMark />
        <select name="cohortId" required>
          <option value="">Select active cohort</option>
          {cohorts.map((cohort) => (
            <option key={cohort.id} value={cohort.id}>{cohort.label}</option>
          ))}
        </select>
      </label>
      <fieldset className="course-checkboxes full-span">
        <legend>Course selection <RequiredMark /></legend>
        {courses.map((course) => (
          <label className="choice-row" key={course.id}>
            <input name="courseIds" type="checkbox" value={course.id} />
            <span>{course.label}</span>
          </label>
        ))}
      </fieldset>
      <p className="form-help full-span">Select up to 3 courses.</p>
      <input name="password" placeholder="Temporary password" type="password" />
      <button className="button" type="submit">Add student</button>
    </form>
  );
}

export function StudentCsvTools() {
  async function uploadCsv(formData: FormData) {
    "use server";
    await bulkUploadStudentsAction(formData);
  }

  return (
    <section className="card form-grid">
      <h2>Batch enrollment</h2>
      <a className="button secondary" href="/admin/students/template.csv">Download CSV Template</a>
      <form action={uploadCsv} className="form-grid">
        <input accept=".csv,text/csv" name="csv" required type="file" />
        <button className="button" type="submit">Upload CSV</button>
      </form>
      <p className="form-help">Invalid rows are skipped and reported by row number.</p>
    </section>
  );
}

export function AssessmentForm({ courses }: { courses: Option[] }) {
  const questionIndexes = [0, 1, 2, 3, 4];
  const optionIndexes = [0, 1, 2, 3];

  return (
    <form action={createAssessmentAction} className="card form-grid">
      <h2>Multiple-choice assessment builder</h2>
      <input name="title" placeholder="Assessment title" required />
      <select name="courseId" required>
        <option value="">Select course</option>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.label}
          </option>
        ))}
      </select>
      <input name="dueDate" required type="date" />
      <textarea name="description" placeholder="Instructions" required />
      <div className="builder-list">
        {questionIndexes.map((questionIndex) => (
          <fieldset className="builder-block" key={questionIndex}>
            <legend>Question {questionIndex + 1}</legend>
            <textarea
              name={`question_${questionIndex}`}
              placeholder={questionIndex === 0 ? "Question prompt" : "Optional question prompt"}
              required={questionIndex === 0}
            />
            <input
              min="1"
              name={`question_${questionIndex}_points`}
              placeholder="Points"
              type="number"
              defaultValue={1}
            />
            <div className="option-grid">
              {optionIndexes.map((optionIndex) => (
                <label className="choice-row" key={optionIndex}>
                  <input
                    name={`question_${questionIndex}_correct`}
                    required={questionIndex === 0 && optionIndex === 0}
                    type="radio"
                    value={optionIndex}
                  />
                  <span>Correct</span>
                  <input
                    name={`question_${questionIndex}_option_${optionIndex}`}
                    placeholder={`Option ${optionIndex + 1}`}
                    required={questionIndex === 0 && optionIndex < 2}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <button className="button" type="submit">Create assessment</button>
    </form>
  );
}

export function BroadcastForm() {
  return (
    <form action={createBroadcastAction} className="card form-grid">
      <h2>Send broadcast</h2>
      <input name="title" placeholder="Subject" required />
      <select name="audience" required>
        <option value="All users">All users</option>
        <option value="Students">Students</option>
        <option value="Instructors">Instructors</option>
      </select>
      <textarea name="message" placeholder="Message" required />
      <button className="button" type="submit">Send broadcast</button>
    </form>
  );
}
