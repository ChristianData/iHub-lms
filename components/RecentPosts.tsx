import Link from "next/link";
import { formatDateTime } from "@/lib/lms";

type RecentPost = {
  id: string;
  title: string;
  message: string;
  attachmentUrl: string | null;
  attachmentType: string | null;
  createdAt: Date;
  author: { name: string; role: string };
  course: { title: string } | null;
};

export function RecentPosts({
  posts,
  href
}: {
  posts: RecentPost[];
  href: string;
}) {
  return (
    <section className="record-form" style={{ marginTop: 22 }}>
      <div className="record-header">
        <div>
          <h2>Recent Posts</h2>
          <p>Newest announcements and course updates.</p>
        </div>
        <Link className="button secondary" href={href}>View All Posts</Link>
      </div>
      <div className="grid course-grid">
        {posts.length ? posts.map((post) => (
          <article className="card" key={post.id}>
            <span className="eyebrow">{post.course?.title || post.author.role}</span>
            <h3>{post.title}</h3>
            <p>{post.message}</p>
            <p className="role-note">
              Posted by {post.author.name} ({post.author.role}) - {formatDateTime(post.createdAt)}
            </p>
            {post.attachmentUrl ? (
              <a className="button compact" href={post.attachmentUrl} target="_blank">
                {post.attachmentType === "PDF" ? "Download PDF" : "View attachment"}
              </a>
            ) : null}
          </article>
        )) : (
          <article className="card">
            <h3>No recent posts</h3>
            <p>Announcements will appear here when they are posted.</p>
          </article>
        )}
      </div>
    </section>
  );
}
