import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Role } from "@prisma/client";

const sessionCookie = "ihub_lms_session";

type SessionPayload = {
  userId: string;
  role: Role;
  expiresAt: number;
};

function secret() {
  return process.env.SESSION_SECRET || "development-secret";
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

function encodeSession(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function decodeSession(value?: string): SessionPayload | null {
  if (!value) {
    return null;
  }

  const [body, signature] = value.split(".");

  if (!body || !signature) {
    return null;
  }

  const expected = sign(body);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;

    if (payload.expiresAt < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function createSession(userId: string, role: Role) {
  const cookieStore = await cookies();
  const expiresAt = Date.now() + 1000 * 60 * 60 * 8;

  cookieStore.set(sessionCookie, encodeSession({ userId, role, expiresAt }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt)
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookie);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const payload = decodeSession(cookieStore.get(sessionCookie)?.value);

  if (!payload) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      userId: true,
      name: true,
      email: true,
      username: true,
      role: true,
      focus: true,
      status: true
    }
  });
}

export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (roles && !roles.includes(user.role)) {
    redirect(defaultDashboardForRole(user.role));
  }

  return user;
}

export function defaultDashboardForRole(role: Role) {
  if (role === "ADMIN") {
    return "/admin/dashboard";
  }

  if (role === "SENIOR_MANAGER") {
    return "/admin/dashboard";
  }

  if (role === "FINANCE_ADMIN") {
    return "/admin/finance";
  }

  if (role === "MANAGER") {
    return "/admin/dashboard";
  }

  if (role === "INSTRUCTOR") {
    return "/instructor/dashboard";
  }

  return "/student/dashboard";
}
