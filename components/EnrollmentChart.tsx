"use client";

import { useMemo, useState } from "react";

type EnrollmentChartRow = {
  courseId: string;
  courseTitle: string;
  cohortId: string | null;
  cohortName: string;
  students: number;
};

type CohortOption = {
  id: string;
  name: string;
  isActive: boolean;
};

export function EnrollmentChart({
  rows,
  cohorts
}: {
  rows: EnrollmentChartRow[];
  cohorts: CohortOption[];
}) {
  const [cohortId, setCohortId] = useState("all");
  const [courseId, setCourseId] = useState("all");
  const courses = useMemo(
    () => Array.from(new Map(rows.map((row) => [row.courseId, row.courseTitle])).entries()),
    [rows]
  );
  const filtered = rows.filter((row) => {
    const cohortMatch = cohortId === "all" || row.cohortId === cohortId;
    const courseMatch = courseId === "all" || row.courseId === courseId;
    return cohortMatch && courseMatch;
  });
  const grouped = Array.from(
    filtered.reduce((map, row) => {
      const label = courseId === "all" ? row.courseTitle : row.cohortName;
      map.set(label, (map.get(label) || 0) + row.students);
      return map;
    }, new Map<string, number>())
  ).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...grouped.map(([, total]) => total), 1);

  return (
    <section className="card chart-card">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Enrollment analytics</span>
          <h2>Students by course and cohort</h2>
        </div>
      </div>
      <div className="filter-row">
        <label>
          Cohort
          <select value={cohortId} onChange={(event) => setCohortId(event.target.value)}>
            <option value="all">All cohorts</option>
            {cohorts.map((cohort) => (
              <option key={cohort.id} value={cohort.id}>
                {cohort.name}{cohort.isActive ? " (active)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Course
          <select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
            <option value="all">All courses</option>
            {courses.map(([id, title]) => (
              <option key={id} value={id}>{title}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="bar-chart" role="img" aria-label="Enrollment bar chart">
        {grouped.length ? grouped.map(([label, total]) => (
          <div className="bar-row" key={label}>
            <span>{label}</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${Math.max((total / max) * 100, 4)}%` }} />
            </div>
            <strong>{total}</strong>
          </div>
        )) : (
          <p className="form-help">No enrollment data matches this filter.</p>
        )}
      </div>
    </section>
  );
}
