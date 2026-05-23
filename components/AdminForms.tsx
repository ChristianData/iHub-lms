import {
  createBroadcastAction,
  createCourseAction,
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

export function CourseForm({ instructors }: { instructors: Option[] }) {
  return (
    <form action={createCourseAction} className="card form-grid">
      <h2>Create course</h2>
      <input name="code" placeholder="WEB-201" required />
      <input name="title" placeholder="Course title" required />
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
      <textarea name="description" placeholder="Course description" required />
      <button className="button" type="submit">Create course</button>
    </form>
  );
}

export function InstructorForm() {
  return (
    <form action={createInstructorAction} className="card form-grid">
      <h2>Add instructor</h2>
      <input name="name" placeholder="Full name" required />
      <input name="email" placeholder="Email" required type="email" />
      <input name="username" placeholder="Username" required />
      <input name="focus" placeholder="Focus area" required />
      <input name="password" placeholder="Temporary password" type="password" />
      <button className="button" type="submit">Add instructor</button>
    </form>
  );
}

export function ManagerForm() {
  return (
    <form action={createManagerAction} className="card form-grid">
      <h2>Add manager</h2>
      <input name="name" placeholder="Full name" required />
      <input name="email" placeholder="Email" required type="email" />
      <input name="username" placeholder="Username" required />
      <input name="contactNumber" placeholder="Contact number" />
      <input name="country" placeholder="Country" />
      <input name="city" placeholder="City / State / Province" />
      <input name="password" placeholder="Temporary password" type="password" />
      <button className="button" type="submit">Add manager</button>
    </form>
  );
}

export function StudentForm({ courses }: { courses: Option[] }) {
  return (
    <form action={createStudentAction} className="card form-grid">
      <h2>Add student</h2>
      <input name="name" placeholder="Full name" required />
      <input name="contactNumber" placeholder="Contact number" required />
      <input name="email" placeholder="Email" required type="email" />
      <input name="gender" placeholder="Gender" required />
      <input name="country" placeholder="Country of Residence" required />
      <input name="city" placeholder="City / State / Province" required />
      <input name="educationLevel" placeholder="Current Level of Education" required />
      <input name="username" placeholder="Username" required />
      <select name="paymentStatus" required>
        <option value="">Payment status</option>
        <option value="FULL">Full</option>
        <option value="PARTIAL">Partial</option>
      </select>
      <input name="cohort" placeholder="Cohort, e.g. NPC1" required />
      <select multiple name="courseIds" size={Math.min(Math.max(courses.length, 3), 6)}>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.label}
          </option>
        ))}
      </select>
      <p className="form-help">Select up to 3 courses.</p>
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
