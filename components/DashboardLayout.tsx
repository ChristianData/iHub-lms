import type { Role } from "@prisma/client";
import { Brand } from "@/components/Brand";
import { FormLoadingGuard } from "@/components/FormLoadingGuard";
import { LogoutButton } from "@/components/LogoutButton";
import { roleLabels, type UserRole } from "@/lib/auth";
import { roleNavigation } from "@/lib/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

type DashboardLayoutProps = {
  children: React.ReactNode;
  role: UserRole | Role;
  title: string;
  currentPath: string;
  user: {
    id?: string;
    name: string;
    email: string;
  };
  unreadCount?: number;
};

function normalizeRole(role: UserRole | Role): UserRole {
  return role.toLowerCase() as UserRole;
}

function broadcastHref(role: UserRole) {
  if (role === "instructor") return "/instructor/broadcasts";
  if (role === "student") return "/student/broadcasts";
  return "/admin/broadcasts";
}

async function pendingApprovalCount(role: UserRole, userId?: string) {
  if (!userId) return 0;

  const canApproveExpense = role === "admin" || role === "senior_manager";
  const [courseRequests, managerRequests, expenseRequests] = await Promise.all([
    role === "admin" || role === "senior_manager" || role === "finance_admin" || role === "manager"
      ? prisma.courseRequest.count({ where: { status: "PENDING" } })
      : 0,
    role === "admin"
      ? prisma.managerApprovalRequest.count({ where: { status: "PENDING" } })
      : 0,
    canApproveExpense
      ? prisma.expenseRequest.count({
          where: {
            status: { in: ["PENDING", "PARTIALLY_APPROVED"] },
            requestedById: { not: userId },
            approvals: { none: { approverId: userId } }
          }
        })
      : 0
  ]);

  return courseRequests + managerRequests + expenseRequests;
}

export async function DashboardLayout({
  children,
  role,
  title,
  currentPath,
  user,
  unreadCount
}: DashboardLayoutProps) {
  const normalizedRole = normalizeRole(role);
  const navItems = roleNavigation[normalizedRole];
  const approvalsCount = await pendingApprovalCount(normalizedRole, user.id);

  return (
    <div className="dashboard-shell">
      <FormLoadingGuard />
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav" aria-label={`${roleLabels[normalizedRole]} navigation`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const childIsActive = item.children?.some((child) => currentPath === child.href);
            const isActive = currentPath === item.href || childIsActive;

            return item.children ? (
              <details className="side-group" key={item.href} open={isActive}>
                <summary className={`side-link${isActive ? " active" : ""}`}>
                  <Icon size={18} strokeWidth={2.4} />
                  {item.label}
                  {item.label === "Approvals" && approvalsCount ? <span className="nav-badge">{approvalsCount}</span> : null}
                </summary>
                <div className="side-subnav">
                  {item.children.map((child) => {
                    const ChildIcon = child.icon;
                    const childActive = currentPath === child.href;

                    return (
                      <Link
                        aria-current={childActive ? "page" : undefined}
                        className={`side-link side-sublink${childActive ? " active" : ""}`}
                        href={child.href}
                        key={child.href}
                      >
                        <ChildIcon size={16} strokeWidth={2.3} />
                        {child.label}
                      </Link>
                    );
                  })}
                </div>
              </details>
            ) : (
              <Link
                aria-current={isActive ? "page" : undefined}
                className={`side-link${isActive ? " active" : ""}`}
                href={item.href}
                key={item.href}
              >
                <Icon size={18} strokeWidth={2.4} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title-row">
            <span className="topbar-logo" aria-hidden="true" />
            <div className="topbar-title">
              <strong>{title}</strong>
              <span>{user.name} - {user.email}</span>
            </div>
          </div>
          <div className="topbar-actions">
            <Link className="button secondary compact" href="/tour-guide" target="_blank">
              Download Tour
            </Link>
            {normalizedRole !== "finance_admin" ? (
              <Link className="button secondary compact" href={broadcastHref(normalizedRole)}>
                Broadcasts
              </Link>
            ) : null}
            <Link className="button secondary compact" href="/profile">
              My Profile
            </Link>
            {typeof unreadCount === "number" ? (
              <Link className="button secondary compact" href="/messages">
                Messages ({unreadCount})
              </Link>
            ) : null}
            <span className="role-pill">{roleLabels[normalizedRole]}</span>
            <LogoutButton />
          </div>
        </header>
        <section className="content">{children}</section>
      </main>
    </div>
  );
}
