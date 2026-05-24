import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export async function visibleBroadcastWhere(user: { id: string; role: Role }) {
  if (user.role === "ADMIN" || user.role === "MANAGER") return {};
  const systemAuthorRoles = [Role.ADMIN, Role.SENIOR_MANAGER, Role.MANAGER];
  if (user.role === "INSTRUCTOR") {
    return {
      OR: [
        { author: { role: { in: systemAuthorRoles } }, courseId: null },
        { author: { role: { in: systemAuthorRoles } }, audience: "All users" },
        { author: { role: { in: systemAuthorRoles } }, audience: "Instructors" },
        { authorId: user.id }
      ]
    };
  }
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: user.id, status: "ACTIVE" },
    select: { courseId: true }
  });
  const courseIds = enrollments.map((enrollment) => enrollment.courseId);
  return {
    OR: [
      { author: { role: { in: systemAuthorRoles } }, courseId: null },
      { author: { role: { in: systemAuthorRoles } }, audience: "All users" },
      { author: { role: { in: systemAuthorRoles } }, audience: "Students" },
      { courseId: { in: courseIds } }
    ]
  };
}

export async function unreadBroadcastCount(user: { id: string; role: Role }) {
  const where = await visibleBroadcastWhere(user);
  return prisma.broadcast.count({
    where: {
      ...where,
      reads: { none: { userId: user.id } }
    }
  });
}
