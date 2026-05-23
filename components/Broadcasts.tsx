import Link from "next/link";
import {
  createBroadcastPostAction,
  deleteBroadcastPostAction,
  updateBroadcastPostAction
} from "@/app/broadcasts/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { formatDateTime } from "@/lib/lms";

type CourseOption = { id: string; title: string };
type BroadcastItem = {
  id: string;
  title: string;
  message: string;
  audience: string;
  attachmentUrl: string | null;
  attachmentType: string | null;
  createdAt: Date;
  author: { name: string; role: string };
  course: { title: string } | null;
};

export function BroadcastPostForm({
  courses,
  role
}: {
  courses: CourseOption[];
  role: "ADMIN" | "MANAGER" | "INSTRUCTOR";
}) {
  return (
    <form action={createBroadcastPostAction} className="card form-grid">
      <h2>Create broadcast post</h2>
      <input name="title" placeholder="Post title" required />
      {role === "ADMIN" || role === "MANAGER" ? (
        <select name="audience" required>
          <option value="All users">All users</option>
          <option value="Students">Students</option>
          <option value="Instructors">Instructors</option>
          <option value="Course">Specific course</option>
        </select>
      ) : (
        <input name="audience" type="hidden" value="Course" />
      )}
      <select name="courseId">
        <option value="">{role === "ADMIN" || role === "MANAGER" ? "Optional course" : "Select course"}</option>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>{course.title}</option>
        ))}
      </select>
      <textarea name="message" placeholder="Message/content" required />
      <input accept="application/pdf,image/png,image/jpeg,image/webp" name="attachment" type="file" />
      <input name="attachmentLink" placeholder="Optional attachment link" type="url" />
      <button className="button" type="submit">Post announcement</button>
    </form>
  );
}

export function BroadcastFeed({
  broadcasts,
  canManage = false,
  editBasePath = "/admin/broadcasts"
}: {
  broadcasts: BroadcastItem[];
  canManage?: boolean;
  editBasePath?: string;
}) {
  return (
    <div className="content-list">
      {broadcasts.length ? broadcasts.map((post) => (
        <article className="card record-form" key={post.id}>
          <div className="record-header">
            <div>
              <span className="eyebrow">{post.course?.title || post.audience}</span>
              <h2>{post.title}</h2>
              <p>Posted by {post.author.name} ({post.author.role}) - {formatDateTime(post.createdAt)}</p>
            </div>
          </div>
          <p>{post.message}</p>
          <div className="row-actions">
            {post.attachmentUrl ? (
              <a className="button secondary compact" href={post.attachmentUrl} target="_blank">
                {post.attachmentType === "PDF" ? "Download PDF" : "View attachment"}
              </a>
            ) : null}
            {canManage ? (
              <>
                <Link
                  className="button compact"
                  href={`${editBasePath}/${post.id}`}
                >
                  Edit
                </Link>
                <form action={deleteBroadcastPostAction}>
                  <input name="id" type="hidden" value={post.id} />
                  <ConfirmSubmitButton
                    className="button danger compact"
                    message={`Are you sure you want to delete "${post.title}"? This action cannot be undone.`}
                  >
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </>
            ) : null}
          </div>
        </article>
      )) : <p className="form-error">No broadcast posts are available yet.</p>}
    </div>
  );
}

export function BroadcastEditForm({
  post,
  courses,
  role
}: {
  post: BroadcastItem;
  courses: CourseOption[];
  role: "ADMIN" | "MANAGER" | "INSTRUCTOR";
}) {
  return (
    <form action={updateBroadcastPostAction} className="card form-grid">
      <input name="id" type="hidden" value={post.id} />
      <h2>Edit broadcast post</h2>
      <input name="title" placeholder="Post title" required defaultValue={post.title} />
      {role === "ADMIN" || role === "MANAGER" ? (
        <select name="audience" required defaultValue={post.audience}>
          <option value="All users">All users</option>
          <option value="Students">Students</option>
          <option value="Instructors">Instructors</option>
          <option value="Course">Specific course</option>
        </select>
      ) : (
        <input name="audience" type="hidden" value="Course" />
      )}
      <select name="courseId" defaultValue={post.course ? courses.find((course) => course.title === post.course?.title)?.id || "" : ""}>
        <option value="">{role === "ADMIN" || role === "MANAGER" ? "Optional course" : "Select course"}</option>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>{course.title}</option>
        ))}
      </select>
      <textarea name="message" placeholder="Message/content" required defaultValue={post.message} />
      <input accept="application/pdf,image/png,image/jpeg,image/webp" name="attachment" type="file" />
      <input name="attachmentLink" placeholder="Optional replacement attachment link" type="url" />
      <button className="button" type="submit">Save broadcast</button>
    </form>
  );
}
