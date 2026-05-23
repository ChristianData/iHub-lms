"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { createSession, defaultDashboardForRole } from "@/lib/session";

export async function loginAction(formData: FormData) {
  const identifier = String(formData.get("identifier") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "");

  if (!identifier || !password) {
    redirect("/login?error=missing");
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }]
    }
  });

  if (!user || user.status !== "ACTIVE" || !verifyPassword(password, user.passwordHash)) {
    redirect("/login?error=invalid");
  }

  await createSession(user.id, user.role);

  if (next && next.startsWith("/")) {
    redirect(next);
  }

  redirect(defaultDashboardForRole(user.role));
}
