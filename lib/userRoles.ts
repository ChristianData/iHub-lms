import { Role } from "@prisma/client";

export const roleOrder: Role[] = [
  Role.ADMIN,
  Role.SENIOR_MANAGER,
  Role.FINANCE_ADMIN,
  Role.MANAGER,
  Role.INSTRUCTOR,
  Role.STUDENT
];

export const roleMeta: Record<Role, { slug: string; label: string; description: string }> = {
  ADMIN: {
    slug: "admin",
    label: "Admin",
    description: "Full system administration, user management, approvals, reports, and finance oversight."
  },
  SENIOR_MANAGER: {
    slug: "senior-manager",
    label: "Senior Manager",
    description: "Admin-like operational access with finance approval authority and restricted senior user creation."
  },
  FINANCE_ADMIN: {
    slug: "finance-admin",
    label: "Finance Admin",
    description: "Manager-level access plus finance transaction entry, expense requests, and finance reporting."
  },
  MANAGER: {
    slug: "manager",
    label: "Manager",
    description: "Operational management for courses, cohorts, instructors, students, and reports."
  },
  INSTRUCTOR: {
    slug: "instructor",
    label: "Instructor",
    description: "Course delivery, attendance, assessments, course materials, and course broadcasts."
  },
  STUDENT: {
    slug: "student",
    label: "Student",
    description: "Learner access to enrolled courses, assessments, attendance, broadcasts, and profile tools."
  }
};

export function roleFromSlug(slug: string) {
  return roleOrder.find((role) => roleMeta[role].slug === slug) || null;
}

export function canManageRole(actor: Role, target: Role) {
  if (actor === Role.ADMIN) return true;
  const seniorRestricted: Role[] = [Role.ADMIN, Role.SENIOR_MANAGER];
  if (actor === Role.SENIOR_MANAGER) return !seniorRestricted.includes(target);
  if (actor === Role.FINANCE_ADMIN || actor === Role.MANAGER) {
    const managerAllowed: Role[] = [Role.INSTRUCTOR, Role.STUDENT];
    return managerAllowed.includes(target);
  }
  return false;
}

export function canViewUsers(actor: Role) {
  const userManagers: Role[] = [Role.ADMIN, Role.SENIOR_MANAGER, Role.FINANCE_ADMIN, Role.MANAGER];
  return userManagers.includes(actor);
}
