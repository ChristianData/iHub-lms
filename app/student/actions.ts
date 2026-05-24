"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";
import { SubmissionStatus } from "@prisma/client";

export async function submitAssessmentAction(formData: FormData) {
  const user = await requireUser(["STUDENT"]);
  const assessmentId = String(formData.get("assessmentId") || "");

  if (!assessmentId) {
    return;
  }

  await prisma.submission.upsert({
    where: {
      assessmentId_studentId: {
        assessmentId,
        studentId: user.id
      }
    },
    update: {
      status: SubmissionStatus.SUBMITTED,
      submittedAt: new Date()
    },
    create: {
      publicId: await nextSystemId(idPrefixes.SUBMISSION),
      assessmentId,
      studentId: user.id,
      status: SubmissionStatus.SUBMITTED,
      submittedAt: new Date()
    }
  });

  revalidatePath("/student/assessments");
  revalidatePath("/student/dashboard");
}
