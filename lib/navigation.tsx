import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Mail,
  Newspaper,
  UserCircle,
  Presentation,
  ShieldCheck,
  Users
} from "lucide-react";
import type { UserRole } from "./auth";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  managerHidden?: boolean;
  children?: NavItem[];
};

export const roleNavigation: Record<UserRole, NavItem[]> = {
  admin: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    {
      href: "/admin/users",
      label: "Users",
      icon: Users,
      children: [
        { href: "/admin/managers", label: "Managers", icon: ShieldCheck, managerHidden: true },
        { href: "/admin/instructors", label: "Instructors", icon: Presentation },
        { href: "/admin/students", label: "Students", icon: GraduationCap }
      ]
    },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: ShieldCheck,
      children: [
        { href: "/admin/course-requests", label: "Add/Drop Requests", icon: ClipboardCheck },
        { href: "/admin/manager-approvals", label: "Manager Approvals", icon: ShieldCheck }
      ]
    },
    { href: "/admin/attendance", label: "Attendance", icon: Users },
    { href: "/admin/assessments", label: "Assessments", icon: ClipboardCheck },
    { href: "/admin/broadcasts", label: "Broadcasts", icon: Megaphone },
    { href: "/profile", label: "My Profile", icon: UserCircle }
  ],
  manager: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    {
      href: "/admin/users",
      label: "Users",
      icon: Users,
      children: [
        { href: "/admin/instructors", label: "Instructors", icon: Presentation },
        { href: "/admin/students", label: "Students", icon: GraduationCap }
      ]
    },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: ShieldCheck,
      children: [
        { href: "/admin/course-requests", label: "Add/Drop Requests", icon: ClipboardCheck },
        { href: "/admin/manager-approvals", label: "Manager Approvals", icon: ShieldCheck }
      ]
    },
    { href: "/admin/attendance", label: "Attendance", icon: Users },
    { href: "/admin/assessments", label: "Assessments", icon: ClipboardCheck },
    { href: "/admin/broadcasts", label: "Broadcasts", icon: Megaphone },
    { href: "/profile", label: "My Profile", icon: UserCircle }
  ],
  instructor: [
    { href: "/instructor/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/instructor/courses", label: "Courses", icon: BookOpen },
    { href: "/instructor/attendance", label: "Attendance", icon: Users },
    {
      href: "/instructor/assessments",
      label: "Assessments",
      icon: ClipboardCheck
    },
    { href: "/instructor/broadcasts", label: "Broadcasts", icon: Megaphone },
    { href: "/messages", label: "Messages", icon: Mail },
    { href: "/profile", label: "My Profile", icon: UserCircle }
  ],
  student: [
    { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/student/courses", label: "Courses", icon: BookOpen },
    {
      href: "/student/assessments",
      label: "Assessments",
      icon: ClipboardCheck
    },
    { href: "/student/broadcasts", label: "Broadcasts", icon: Megaphone },
    { href: "/messages", label: "Messages", icon: Mail },
    { href: "/profile", label: "My Profile", icon: UserCircle }
  ]
};

export const publicNavigation = [
  { href: "/#work", label: "Work" },
  { href: "/#courses", label: "Courses" },
  { href: "/#news", label: "News" },
  { href: "/login", label: "Login" }
];

export const contentNavigation = {
  newsIcon: Newspaper
};
