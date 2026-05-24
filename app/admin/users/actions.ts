"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { nextSystemId, prefixForRole } from "@/lib/systemIds";
import { canManageRole, roleFromSlug, roleMeta } from "@/lib/userRoles";
import { Role, UserStatus } from "@prisma/client";

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();
  if (!value) throw new Error(`${key} is required`);
  return value;
}

async function requireManagerForRole(slug: string) {
  const user = await requireUser([Role.ADMIN, Role.SENIOR_MANAGER, Role.FINANCE_ADMIN, Role.MANAGER]);
  const role = roleFromSlug(slug);
  if (!role || !canManageRole(user.role, role)) {
    redirect("/admin/users");
  }
  return { user, role };
}

async function existingUserMessage(username: string, email: string, id?: string) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }], ...(id ? { NOT: { id } } : {}) },
    select: { username: true, email: true }
  });
  if (!existing) return null;
  return existing.username === username
    ? `Username "${username}" is already in use.`
    : `Email "${email}" is already in use.`;
}

export async function createUserForRoleAction(formData: FormData) {
  const slug = required(formData, "roleSlug");
  const { role } = await requireManagerForRole(slug);
  const username = required(formData, "username").toLowerCase();
  const email = required(formData, "email").toLowerCase();
  const duplicate = await existingUserMessage(username, email);

  if (duplicate) {
    redirect(`/admin/users/${slug}/new?error=${encodeURIComponent(duplicate)}`);
  }

  await prisma.user.create({
    data: {
      userId: await nextSystemId(prefixForRole(role)),
      name: required(formData, "name"),
      email,
      username,
      passwordHash: hashPassword("iHub@pass"),
      role,
      contactNumber: String(formData.get("contactNumber") || "").trim() || null,
      country: String(formData.get("country") || "").trim() || null,
      city: String(formData.get("city") || "").trim() || null,
      focus: role === Role.INSTRUCTOR ? String(formData.get("focus") || "").trim() || "Instruction" : null,
      mustChangePassword: true
    }
  });

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${slug}`);
  redirect(`/admin/users/${slug}`);
}

export async function updateUserForRoleAction(formData: FormData) {
  const slug = required(formData, "roleSlug");
  const { role } = await requireManagerForRole(slug);
  const id = required(formData, "id");
  const email = required(formData, "email").toLowerCase();
  const duplicate = await existingUserMessage("__unchanged__", email, id);

  if (duplicate) {
    redirect(`/admin/users/${slug}/${id}?error=${encodeURIComponent(duplicate)}`);
  }

  await prisma.user.update({
    where: { id, role },
    data: {
      name: required(formData, "name"),
      email,
      status: required(formData, "status") as UserStatus,
      contactNumber: String(formData.get("contactNumber") || "").trim() || null,
      country: String(formData.get("country") || "").trim() || null,
      city: String(formData.get("city") || "").trim() || null,
      focus: role === Role.INSTRUCTOR ? String(formData.get("focus") || "").trim() || "Instruction" : null
    }
  });

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${slug}`);
  redirect(`/admin/users/${slug}`);
}

export async function deleteUserForRoleAction(formData: FormData) {
  const slug = required(formData, "roleSlug");
  const { role } = await requireManagerForRole(slug);
  const id = required(formData, "id");

  if (role === Role.STUDENT) {
    await prisma.$transaction([
      prisma.submissionAnswer.deleteMany({ where: { submission: { studentId: id } } }),
      prisma.broadcastRead.deleteMany({ where: { userId: id } }),
      prisma.cohortStudent.deleteMany({ where: { studentId: id } }),
      prisma.courseRequest.deleteMany({ where: { studentId: id } }),
      prisma.attendanceRecord.deleteMany({ where: { studentId: id } }),
      prisma.submission.deleteMany({ where: { studentId: id } }),
      prisma.enrollment.deleteMany({ where: { studentId: id } }),
      prisma.user.delete({ where: { id, role } })
    ]);
  } else if (role === Role.INSTRUCTOR) {
    await prisma.$transaction([
      prisma.attendanceRecord.updateMany({ where: { recordedById: id }, data: { recordedById: null } }),
      prisma.course.updateMany({ where: { instructorId: id }, data: { instructorId: null } }),
      prisma.user.delete({ where: { id, role } })
    ]);
  } else {
    await prisma.user.delete({ where: { id, role } });
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${roleMeta[role].slug}`);
}
