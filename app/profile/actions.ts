"use server";

import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { hashPassword } from "@/lib/password";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

async function saveProfilePicture(formData: FormData) {
  const file = formData.get("profilePicture");
  if (!(file instanceof File) || !file.size) return null;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Profile picture must be a PNG, JPG, or WebP image.");
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "profiles");
  await fs.mkdir(uploadDir, { recursive: true });
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const fileName = `${Date.now()}-${safeName}`;
  await fs.writeFile(path.join(uploadDir, fileName), Buffer.from(await file.arrayBuffer()));
  return `/uploads/profiles/${fileName}`;
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const profilePicture = await saveProfilePicture(formData);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: text(formData, "name"),
      email: text(formData, "email").toLowerCase(),
      contactNumber: text(formData, "contactNumber") || null,
      gender: user.role === "STUDENT" ? text(formData, "gender") || null : undefined,
      country: text(formData, "country") || null,
      city: text(formData, "city") || null,
      educationLevel: user.role === "STUDENT" ? text(formData, "educationLevel") || null : undefined,
      bio: user.role === "INSTRUCTOR" ? text(formData, "bio") || null : undefined,
      ...(profilePicture ? { profilePicture } : {})
    }
  });

  revalidatePath("/profile");
}

export async function changePasswordAction(formData: FormData) {
  const user = await requireUser();
  const currentPassword = text(formData, "currentPassword");
  const newPassword = text(formData, "newPassword");
  const confirmPassword = text(formData, "confirmPassword");

  if (!newPassword || newPassword !== confirmPassword) {
    throw new Error("New password and confirmation must match.");
  }

  const account = await prisma.user.findUnique({ where: { id: user.id } });
  if (!account || !verifyPassword(currentPassword, account.passwordHash)) {
    throw new Error("Current password is incorrect.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hashPassword(newPassword), mustChangePassword: false }
  });

  revalidatePath("/profile");
}
