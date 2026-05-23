import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { createSession, defaultDashboardForRole } from "@/lib/session";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const identifier = String(formData.get("identifier") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "");
  const origin = request.nextUrl.origin;

  if (!identifier || !password) {
    return NextResponse.redirect(new URL("/login?error=missing", origin), 303);
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }]
    }
  });

  if (!user || user.status !== "ACTIVE" || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.redirect(new URL("/login?error=invalid", origin), 303);
  }

  await createSession(user.id, user.role);

  return NextResponse.redirect(
    new URL(next && next.startsWith("/") ? next : defaultDashboardForRole(user.role), origin),
    303
  );
}
