export type UserRole = "admin" | "manager" | "instructor" | "student";

export type SessionUser = {
  name: string;
  email: string;
  username: string;
  role: UserRole;
};

export const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  manager: "Manager",
  instructor: "Instructor",
  student: "Student"
};

export const demoUsers: Record<UserRole, SessionUser> = {
  admin: {
    name: "Christian Doe",
    email: "Christiandoe94@gmail.com",
    username: "program_manager",
    role: "admin"
  },
  manager: {
    name: "iHub Manager",
    email: "manager@innovationshub.lr",
    username: "manager",
    role: "manager"
  },
  instructor: {
    name: "Samuel Kromah",
    email: "instructor@innovationshub.lr",
    username: "instructor",
    role: "instructor"
  },
  student: {
    name: "Grace Kollie",
    email: "student@innovationshub.lr",
    username: "student",
    role: "student"
  }
};

export const adminLogin = {
  email: "Christiandoe94@gmail.com",
  username: "program_manager",
  password: "#iHub@1234",
  role: "admin" as const
};

export function getDemoUser(role: UserRole = "admin") {
  return demoUsers[role];
}

export function canAccessPath(role: UserRole, pathname: string) {
  if (pathname.startsWith("/admin")) {
    return role === "admin" || role === "manager";
  }

  if (pathname.startsWith("/instructor")) {
    return role === "instructor";
  }

  if (pathname.startsWith("/student")) {
    return role === "student";
  }

  return pathname === "/dashboard";
}

export function defaultDashboardFor(role: UserRole) {
  return `/${role}/dashboard`;
}
