"use client";

import { useMemo, useState } from "react";

type Row = {
  courseId: string;
  courseTitle: string;
  total: number;
  completed: number;
  pending: number;
};

export function CohortStatusChart({ rows }: { rows: Row[] }) {
  const [courseId, setCourseId] = useState("all");
  const [status, setStatus] = useState("all");
  const filtered = useMemo(() => rows.filter((row) => courseId === "all" || row.courseId === courseId), [rows, courseId]);
  const max = Math.max(...filtered.map((row) => row.total), 1);

  return (
    <section className="card chart-card">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Cohort progress</span>
          <h2>Student status by course</h2>
        </div>
      </div>
      <div className="filter-row">
        <label>
          Course
          <select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
            <option value="all">All courses</option>
            {rows.map((row) => <option key={row.courseId} value={row.courseId}>{row.courseTitle}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
          </select>
        </label>
      </div>
      <div className="bar-chart">
        {filtered.map((row) => (
          <div className="stacked-bar-row" key={row.courseId}>
            <span>{row.courseTitle}</span>
            <div className="stacked-bars">
              {(status === "all" || status === "completed") ? (
                <div className="bar-fill completed" style={{ width: `${Math.max((row.completed / max) * 100, row.completed ? 4 : 0)}%` }}>
                  {row.completed ? `C ${row.completed}` : ""}
                </div>
              ) : null}
              {(status === "all" || status === "pending") ? (
                <div className="bar-fill pending" style={{ width: `${Math.max((row.pending / max) * 100, row.pending ? 4 : 0)}%` }}>
                  {row.pending ? `P ${row.pending}` : ""}
                </div>
              ) : null}
              {status === "all" ? (
                <div className="bar-fill total" style={{ width: `${Math.max((row.total / max) * 100, row.total ? 4 : 0)}%` }}>
                  Total {row.total}
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
