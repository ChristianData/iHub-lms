import { createCourseContentAction, deleteCourseContentAction } from "@/app/course-content/actions";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";

type CourseContentItem = {
  id: string;
  title: string;
  type: string;
  url: string;
  fileName: string | null;
  createdAt: Date;
  uploadedBy: { name: string };
};

export function CourseContentManager({
  courseId,
  content,
  canManage = true
}: {
  courseId: string;
  content: CourseContentItem[];
  canManage?: boolean;
}) {
  return (
    <section className="card record-form">
      <div className="record-header">
        <div>
          <span className="eyebrow">Course content</span>
          <h2>PDFs and resource links</h2>
        </div>
      </div>

      {canManage ? (
        <form action={createCourseContentAction} className="content-upload-form">
          <input name="courseId" type="hidden" value={courseId} />
          <input name="title" placeholder="Content title" required />
          <input accept="application/pdf,.pdf" name="pdf" type="file" />
          <input name="linkUrl" placeholder="https://example.com/resource" type="url" />
          <p className="form-help">Upload one PDF or add one link. Enrolled students can download or open it.</p>
          <button className="button" type="submit">Add content</button>
        </form>
      ) : null}

      <div className="content-list">
        {content.length ? (
          content.map((item) => (
            <article className="content-row" key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <p>
                  {item.type} · {item.fileName || item.url} · Uploaded by {item.uploadedBy.name}
                </p>
              </div>
              <div className="row-actions">
                <a className="button compact" href={item.url} download={item.type === "PDF" ? true : undefined} target={item.type === "LINK" ? "_blank" : undefined}>
                  {item.type === "PDF" ? "Download" : "Open"}
                </a>
                {canManage ? (
                  <form action={deleteCourseContentAction}>
                    <input name="id" type="hidden" value={item.id} />
                    <input name="courseId" type="hidden" value={courseId} />
                    <ConfirmSubmitButton
                      className="button danger compact"
                      message={`Are you sure you want to delete "${item.title}"? This action cannot be undone.`}
                    >
                      Delete
                    </ConfirmSubmitButton>
                  </form>
                ) : null}
              </div>
            </article>
          ))
        ) : (
          <p className="role-note">No course content has been uploaded yet.</p>
        )}
      </div>
    </section>
  );
}
