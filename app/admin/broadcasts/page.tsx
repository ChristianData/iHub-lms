import { BroadcastFeed, BroadcastPostForm } from "@/components/Broadcasts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { Prisma, Role } from "@prisma/client";

type AdminBroadcastsPageProps = { searchParams?: Promise<{ filter?: string }> };

export default async function AdminBroadcastsPage({ searchParams }: AdminBroadcastsPageProps) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const filter = (await searchParams)?.filter || "all";
  const where: Prisma.BroadcastWhereInput =
    filter === "admin"
      ? { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.FINANCE_ADMIN, Role.MANAGER] } } }
      : filter === "course"
        ? { courseId: { not: null } }
        : {};
  const [broadcasts, courses, adminPosts, coursePosts] = await Promise.all([
    prisma.broadcast.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { author: { select: { name: true, role: true } }, course: { select: { title: true } } }
    }),
    prisma.course.findMany({ where: { status: "ACTIVE" }, orderBy: { title: "asc" } }),
    prisma.broadcast.count({ where: { courseId: null } }),
    prisma.broadcast.count({ where: { courseId: { not: null } } })
  ]);

  return (
    <DashboardLayout currentPath="/admin/broadcasts" role={user.role} title="Admin broadcasts" user={user}>
      <h1 className="page-title">Broadcast posts</h1>
      <BroadcastPostForm courses={courses} role={user.role as "ADMIN" | "MANAGER"} />
      <Stats
        items={[
          { label: "All posts", value: broadcasts.length },
          { label: "Admin announcements", value: adminPosts },
          { label: "Course announcements", value: coursePosts },
          { label: "Access", value: "Full" }
        ]}
      />
      <form className="card form-grid">
        <h2>Filter posts</h2>
        <select name="filter" defaultValue={filter}>
          <option value="all">All posts</option>
          <option value="admin">Admin announcements</option>
          <option value="course">Course announcements</option>
        </select>
        <button className="button" type="submit">Apply filter</button>
      </form>
      <BroadcastFeed broadcasts={broadcasts} canManage />
    </DashboardLayout>
  );
}
