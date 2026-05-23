import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BroadcastEditForm } from "@/components/Broadcasts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type BroadcastEditPageProps = { params: Promise<{ id: string }> };

export default async function InstructorBroadcastEditPage({ params }: BroadcastEditPageProps) {
  const user = await requireUser(["INSTRUCTOR"]);
  const { id } = await params;
  const [post, courses] = await Promise.all([
    prisma.broadcast.findUnique({
      where: { id },
      include: { author: { select: { name: true, role: true } }, course: { select: { title: true } } }
    }),
    prisma.course.findMany({ where: { status: "ACTIVE", instructorId: user.id }, orderBy: { title: "asc" } })
  ]);

  if (!post) notFound();
  if (post.authorId !== user.id) redirect("/instructor/broadcasts");

  return (
    <DashboardLayout currentPath="/instructor/broadcasts" role="INSTRUCTOR" title="Edit broadcast" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/instructor/broadcasts">Back to broadcasts</Link>
      </div>
      <BroadcastEditForm courses={courses} post={post} role="INSTRUCTOR" />
    </DashboardLayout>
  );
}
