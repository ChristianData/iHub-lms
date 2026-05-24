import Link from "next/link";
import { notFound } from "next/navigation";
import { BroadcastEditForm } from "@/components/Broadcasts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type BroadcastEditPageProps = { params: Promise<{ id: string }> };

export default async function AdminBroadcastEditPage({ params }: BroadcastEditPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const { id } = await params;
  const [post, courses] = await Promise.all([
    prisma.broadcast.findUnique({
      where: { id },
      include: { author: { select: { name: true, role: true } }, course: { select: { title: true } } }
    }),
    prisma.course.findMany({ where: { status: "ACTIVE" }, orderBy: { title: "asc" } })
  ]);

  if (!post) notFound();

  return (
    <DashboardLayout currentPath="/admin/broadcasts" role={user.role} title="Edit broadcast" user={user}>
      <div style={{ marginBottom: 18 }}>
        <Link className="button secondary" href="/admin/broadcasts">Back to broadcasts</Link>
      </div>
      <BroadcastEditForm courses={courses} post={post} role={user.role as "ADMIN" | "MANAGER"} />
    </DashboardLayout>
  );
}
