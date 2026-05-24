import {
  BookOpen,
  ClipboardCheck,
  CircleDollarSign,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Newspaper,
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
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    { href: "/admin/cohorts", label: "Cohorts", icon: GraduationCap },
    { href: "/admin/attendance", label: "Attendance", icon: Users },
    { href: "/admin/assessments", label: "Assessments", icon: ClipboardCheck },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: ShieldCheck,
      children: [
        { href: "/admin/course-requests", label: "Add/Drop Requests", icon: ClipboardCheck },
        { href: "/admin/manager-approvals", label: "Manager Approvals", icon: ShieldCheck },
        { href: "/admin/finance/expenses", label: "Expense Approvals", icon: CircleDollarSign }
      ]
    },
    { href: "/admin/finance", label: "Finance", icon: CircleDollarSign }
  ],
  senior_manager: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    { href: "/admin/cohorts", label: "Cohorts", icon: GraduationCap },
    { href: "/admin/attendance", label: "Attendance", icon: Users },
    { href: "/admin/assessments", label: "Assessments", icon: ClipboardCheck },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: ShieldCheck,
      children: [
        { href: "/admin/course-requests", label: "Add/Drop Requests", icon: ClipboardCheck },
        { href: "/admin/manager-approvals", label: "Manager Approvals", icon: ShieldCheck },
        { href: "/admin/finance/expenses", label: "Expense Approvals", icon: CircleDollarSign }
      ]
    },
    { href: "/admin/finance", label: "Finance", icon: CircleDollarSign }
  ],
  finance_admin: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    { href: "/admin/cohorts", label: "Cohorts", icon: GraduationCap },
    { href: "/admin/attendance", label: "Attendance", icon: Users },
    { href: "/admin/assessments", label: "Assessments", icon: ClipboardCheck },
    { href: "/admin/finance", label: "Finance", icon: CircleDollarSign },
    { href: "/admin/finance/cash-in", label: "Cash In", icon: CircleDollarSign },
    { href: "/admin/finance/expenses/new", label: "Expense Requests", icon: ClipboardCheck },
    { href: "/admin/finance/reports", label: "Finance Reports", icon: Newspaper }
  ],
  manager: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/courses", label: "Courses", icon: BookOpen },
    { href: "/admin/cohorts", label: "Cohorts", icon: GraduationCap },
    { href: "/admin/attendance", label: "Attendance", icon: Users },
    { href: "/admin/assessments", label: "Assessments", icon: ClipboardCheck },
    {
      href: "/admin/approvals",
      label: "Approvals",
      icon: ShieldCheck,
      children: [
        { href: "/admin/course-requests", label: "Add/Drop Requests", icon: ClipboardCheck },
        { href: "/admin/manager-approvals", label: "Manager Approvals", icon: ShieldCheck }
      ]
    }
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
    { href: "/messages", label: "Messages", icon: Mail }
  ],
  student: [
    { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/student/courses", label: "Courses", icon: BookOpen },
    {
      href: "/student/assessments",
      label: "Assessments",
      icon: ClipboardCheck
    },
    { href: "/messages", label: "Messages", icon: Mail }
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
