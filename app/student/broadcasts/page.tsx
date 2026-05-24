import { BroadcastFeed } from "@/components/Broadcasts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { Role } from "@prisma/client";

type StudentBroadcastsPageProps = { searchParams?: Promise<{ filter?: string }> };

export default async function StudentBroadcastsPage({ searchParams }: StudentBroadcastsPageProps) {
  const user = await requireUser(["STUDENT"]);
  const filter = (await searchParams)?.filter || "all";
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: user.id, status: "ACTIVE" },
    select: { courseId: true }
  });
  const courseIds = enrollments.map((enrollment) => enrollment.courseId);
  const broadcasts = await prisma.broadcast.findMany({
    where: {
      AND: [
        filter === "admin" ? { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } } } : {},
        filter === "course" ? { courseId: { not: null } } : {},
        {
          OR: [
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, courseId: null },
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, audience: "All users" },
            { author: { role: { in: [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER] } }, audience: "Students" },
            { courseId: { in: courseIds } }
          ]
        }
      ]
    },
    orderBy: { createdAt: "desc" },
    include: { author: { select: { name: true, role: true } }, course: { select: { title: true } } }
  });

  return (
    <DashboardLayout currentPath="/student/broadcasts" role="STUDENT" title="Broadcasts" user={user}>
      <h1 className="page-title">Announcements</h1>
      <form className="card form-grid">
        <h2>Filter posts</h2>
        <select name="filter" defaultValue={filter}>
          <option value="all">All posts</option>
          <option value="admin">Admin announcements</option>
          <option value="course">Course announcements</option>
        </select>
        <button className="button" type="submit">Apply filter</button>
      </form>
      <BroadcastFeed broadcasts={broadcasts} />
    </DashboardLayout>
  );
}
