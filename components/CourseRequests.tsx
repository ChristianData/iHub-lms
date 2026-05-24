"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { createCourseRequestAction, reviewCourseRequestAction } from "@/app/course-requests/actions";
import { formatStatus } from "@/lib/lms";

type RequestRow = {
  id: string;
  publicId: string | null;
  type: string;
  reason: string;
  status: string;
  createdAtLabel: string;
  student: { id: string; name: string; userId: string | null; username: string };
  course: { id: string; title: string };
};

export function CourseRequestForm({ courseId, type }: { courseId: string; type: "ADD" | "DROP" }) {
  return (
    <form action={createCourseRequestAction} className="inline-edit-form">
      <input name="courseId" type="hidden" value={courseId} />
      <input name="type" type="hidden" value={type} />
      <textarea name="reason" placeholder={`Reason to ${type.toLowerCase()} this course`} required />
      <button className="button compact" type="submit">Request to {type === "ADD" ? "Add" : "Drop"} Course</button>
    </form>
  );
}

export function AdminCourseRequestsTable({ requests }: { requests: RequestRow[] }) {
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const courses = useMemo(
    () => Array.from(new Map(requests.map((request) => [request.course.id, request.course])).values()),
    [requests]
  );
  const filteredRequests = requests.filter((request) => {
    const matchesType = typeFilter === "ALL" || request.type === typeFilter;
    const matchesCourse = courseFilter === "ALL" || request.course.id === courseFilter;
    const matchesStatus = statusFilter === "ALL" || request.status === statusFilter;
    return matchesType && matchesCourse && matchesStatus;
  });

  return (
    <article className="card table-card">
      <div className="filter-bar">
        <label>
          Request type
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="ALL">All</option>
            <option value="ADD">Add</option>
            <option value="DROP">Drop</option>
          </select>
        </label>
        <label>
          Course
          <select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}>
            <option value="ALL">All courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">All</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </label>
      </div>
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Request ID</th>
            <th>User ID</th>
            <th>Course</th>
            <th>Type</th>
            <th>Reason</th>
            <th>Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredRequests.map((request) => (
            <tr key={request.id}>
              <td><Link href={`/students/${request.student.id}/details`}>{request.student.name}</Link></td>
              <td>{request.publicId || "Pending"}</td>
              <td><Link href={`/students/${request.student.id}/details`}>{request.student.userId || request.student.username}</Link></td>
              <td>{request.course.title}</td>
              <td>{formatStatus(request.type)}</td>
              <td>{request.reason}</td>
              <td>{request.createdAtLabel}</td>
              <td><span className="status">{formatStatus(request.status)}</span></td>
              <td>
                {request.status === "PENDING" ? (
                  <div className="row-actions">
                    <form action={reviewCourseRequestAction}>
                      <input name="id" type="hidden" value={request.id} />
                      <button className="button compact" name="decision" type="submit" value="APPROVED">Approve</button>
                    </form>
                    <form action={reviewCourseRequestAction}>
                      <input name="id" type="hidden" value={request.id} />
                      <button className="button danger compact" name="decision" type="submit" value="REJECTED">Reject</button>
                    </form>
                  </div>
                ) : "Reviewed"}
              </td>
            </tr>
          ))}
          {!filteredRequests.length ? (
            <tr>
              <td colSpan={9}>No add/drop requests match the selected filters.</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </article>
  );
}
