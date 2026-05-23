import { BroadcastFeed, BroadcastPostForm } from "@/components/Broadcasts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function InstructorBroadcastsPage() {
  const user = await requireUser(["INSTRUCTOR"]);
  const [courses, broadcasts] = await Promise.all([
    prisma.course.findMany({ where: { instructorId: user.id, status: "ACTIVE" }, orderBy: { title: "asc" } }),
    prisma.broadcast.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      include: { author: { select: { name: true, role: true } }, course: { select: { title: true } } }
    })
  ]);

  return (
    <DashboardLayout currentPath="/instructor/broadcasts" role="INSTRUCTOR" title="Broadcasts" user={user}>
      <h1 className="page-title">Course broadcasts</h1>
      <BroadcastPostForm courses={courses} role="INSTRUCTOR" />
      <Stats
        items={[
          { label: "My posts", value: broadcasts.length },
          { label: "Assigned courses", value: courses.length },
          { label: "Audience", value: "My students" },
          { label: "Access", value: "Own posts" }
        ]}
      />
      <BroadcastFeed broadcasts={broadcasts} canManage editBasePath="/instructor/broadcasts" />
    </DashboardLayout>
  );
}
