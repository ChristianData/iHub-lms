"use client";

import { useMemo, useState } from "react";
import { CourseRequestForm } from "@/components/CourseRequests";
import { formatStatus } from "@/lib/lms";

type CourseOption = {
  id: string;
  code: string;
  title: string;
  description: string;
  status: string;
  allowAddRequests: boolean;
  allowDropRequests: boolean;
  instructor: { name: string } | null;
};

function CourseDetails({ course, mode }: { course: CourseOption; mode: "ADD" | "DROP" }) {
  return (
    <article className="card request-detail-card">
      <div>
        <span className="eyebrow">{course.code}</span>
        <h3>{course.title}</h3>
        <p>{course.description}</p>
      </div>
      <dl className="detail-list">
        <div>
          <dt>Instructor</dt>
          <dd>{course.instructor?.name || "Unassigned"}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{formatStatus(course.status)}</dd>
        </div>
        <div>
          <dt>Add request availability</dt>
          <dd>{course.allowAddRequests ? "Enabled" : "Disabled"}</dd>
        </div>
      </dl>
      <CourseRequestForm courseId={course.id} type={mode} />
    </article>
  );
}

export function StudentCourseRequestSelectors({
  availableCourses,
  enrolledCourses
}: {
  availableCourses: CourseOption[];
  enrolledCourses: CourseOption[];
}) {
  const [addCourseId, setAddCourseId] = useState("");
  const [dropCourseId, setDropCourseId] = useState("");
  const selectedAddCourse = useMemo(
    () => availableCourses.find((course) => course.id === addCourseId),
    [availableCourses, addCourseId]
  );
  const selectedDropCourse = useMemo(
    () => enrolledCourses.find((course) => course.id === dropCourseId),
    [enrolledCourses, dropCourseId]
  );

  return (
    <section className="card record-form" style={{ marginTop: 18 }}>
      <div className="record-header">
        <div>
          <span className="eyebrow">Course requests</span>
          <h2>Available courses and requests</h2>
        </div>
      </div>
      <div className="record-grid">
        <label>
          Select Available Course
          <select value={addCourseId} onChange={(event) => setAddCourseId(event.target.value)}>
            <option value="">Choose course to add</option>
            {availableCourses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code}: {course.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Select Enrolled Course to Drop
          <select value={dropCourseId} onChange={(event) => setDropCourseId(event.target.value)}>
            <option value="">Choose course to drop</option>
            {enrolledCourses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code}: {course.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!availableCourses.length ? <p className="role-note">No courses are currently open for add requests.</p> : null}
      {!enrolledCourses.length ? <p className="role-note">No enrolled courses are currently open for drop requests.</p> : null}
      {selectedAddCourse ? <CourseDetails course={selectedAddCourse} mode="ADD" /> : null}
      {selectedDropCourse ? <CourseDetails course={selectedDropCourse} mode="DROP" /> : null}
    </section>
  );
}

