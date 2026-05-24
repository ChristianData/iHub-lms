import { AdminCourseRequestsTable } from "@/components/CourseRequests";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Stats } from "@/components/PageBlocks";
import { formatDateTime } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminCourseRequestsPage() {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER"]);
  const [requests, pending, approved, rejected] = await Promise.all([
    prisma.courseRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        student: { select: { id: true, name: true, userId: true, username: true } },
        course: { select: { id: true, title: true } }
      }
    }),
    prisma.courseRequest.count({ where: { status: "PENDING" } }),
    prisma.courseRequest.count({ where: { status: "APPROVED" } }),
    prisma.courseRequest.count({ where: { status: "REJECTED" } })
  ]);
  return (
    <DashboardLayout currentPath="/admin/course-requests" role={user.role} title="Add/Drop Requests" user={user}>
      <h1 className="page-title">Add/Drop Requests</h1>
      <Stats items={[{ label: "Pending", value: pending }, { label: "Approved", value: approved }, { label: "Rejected", value: rejected }, { label: "Total", value: requests.length }]} />
      <AdminCourseRequestsTable
        requests={requests.map((request) => ({
          ...request,
          createdAtLabel: formatDateTime(request.createdAt)
        }))}
      />
    </DashboardLayout>
  );
}
