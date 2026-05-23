import { markMessageReadAction } from "@/app/messages/actions";
import { DashboardLayout } from "@/components/DashboardLayout";
import { formatDateTime } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { visibleBroadcastWhere } from "@/lib/broadcasts";
import { requireUser } from "@/lib/session";

export default async function MessagesPage() {
  const user = await requireUser(["INSTRUCTOR", "STUDENT"]);
  const where = await visibleBroadcastWhere(user);
  const messages = await prisma.broadcast.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { name: true, role: true } },
      course: { select: { title: true } },
      reads: { where: { userId: user.id } }
    }
  });
  const role = user.role === "INSTRUCTOR" ? "INSTRUCTOR" : "STUDENT";
  return (
    <DashboardLayout currentPath="/messages" role={role} title="Messages" user={user}>
      <h1 className="page-title">Message Box</h1>
      <div className="content-list">
        {messages.map((message) => {
          const read = message.reads.length > 0;
          return (
            <article className="card record-form" key={message.id}>
              <div className="record-header">
                <div>
                  <span className="eyebrow">{read ? "Read" : "Unread"} {message.course?.title || message.author.role}</span>
                  <h2>{message.title}</h2>
                  <p>Posted by {message.author.name} ({message.author.role}) - {formatDateTime(message.createdAt)}</p>
                </div>
                {!read ? (
                  <form action={markMessageReadAction}>
                    <input name="broadcastId" type="hidden" value={message.id} />
                    <button className="button compact" type="submit">Mark as read</button>
                  </form>
                ) : null}
              </div>
              <p>{message.message}</p>
              {message.attachmentUrl ? <a className="button secondary compact" href={message.attachmentUrl}>View attachment</a> : null}
            </article>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
