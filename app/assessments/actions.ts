"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AssessmentStatus, SubmissionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();

  if (!value) {
    throw new Error(`${key} is required`);
  }

  return value;
}

type ParsedQuestion = {
  prompt: string;
  points: number;
  correctIndex: number;
  options: string[];
};

function parseQuestions(formData: FormData) {
  const questions: ParsedQuestion[] = [];
  const questionCount = Math.max(0, Number(formData.get("questionCount") || 0));

  for (let index = 0; index < questionCount; index += 1) {
    const prompt = String(formData.get(`question_${index}`) || "").trim();

    if (!prompt) {
      continue;
    }

    const optionCount = Math.max(0, Number(formData.get(`question_${index}_optionCount`) || 0));
    const options = Array.from({ length: optionCount }, (_, optionIndex) =>
      String(formData.get(`question_${index}_option_${optionIndex}`) || "").trim()
    );
    const filledOptions = options.filter(Boolean);
    const correctIndex = Number(formData.get(`question_${index}_correct`));
    const points = Math.max(1, Number(formData.get(`question_${index}_points`) || 1));

    if (filledOptions.length < 2) {
      throw new Error("Each question needs at least two answer options.");
    }

    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length || !options[correctIndex]) {
      throw new Error("Each question needs one correct answer.");
    }

    questions.push({ prompt, points, correctIndex, options });
  }

  if (!questions.length) {
    throw new Error("Add at least one question.");
  }

  return questions;
}

export async function createAssessmentAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "MANAGER", "INSTRUCTOR"]);
  const courseId = required(formData, "courseId");
  const questions = parseQuestions(formData);

  const course = await prisma.course.findUnique({ where: { id: courseId } });

  if (!course) {
    throw new Error("Course not found.");
  }

  if (user.role === "INSTRUCTOR" && course.instructorId !== user.id) {
    throw new Error("You can only create assessments for assigned courses.");
  }

  const assessmentId = String(formData.get("assessmentId") || "").trim();
  const data = {
      title: required(formData, "title"),
      description: required(formData, "description"),
      courseId,
      startDate: String(formData.get("startDate") || "").trim()
        ? new Date(String(formData.get("startDate")))
        : null,
      dueDate: new Date(required(formData, "dueDate")),
      status:
        String(formData.get("submitStatus") || formData.get("status")) === "DRAFT"
          ? AssessmentStatus.DRAFT
          : AssessmentStatus.OPEN,
      createdById: user.id,
      questions: {
        create: questions.map((question, questionIndex) => ({
          prompt: question.prompt,
          points: question.points,
          order: questionIndex + 1,
          options: {
            create: question.options
              .map((text, optionIndex) => ({ text, optionIndex }))
              .filter((option) => option.text)
              .map((option) => ({
                text: option.text,
                isCorrect: option.optionIndex === question.correctIndex,
                order: option.optionIndex + 1
              }))
          }
        }))
      }
    };

  if (assessmentId) {
    const existing = await prisma.assessment.findUnique({ where: { id: assessmentId } });
    if (!existing || existing.status !== "DRAFT") throw new Error("Only draft assessments can be edited.");
    if (user.role === "INSTRUCTOR" && existing.createdById !== user.id) {
      throw new Error("You can only edit drafts you created.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.submissionAnswer.deleteMany({ where: { question: { assessmentId } } });
      await tx.assessmentOption.deleteMany({ where: { question: { assessmentId } } });
      await tx.assessmentQuestion.deleteMany({ where: { assessmentId } });
      await tx.assessment.update({ where: { id: assessmentId }, data });
    });
  } else {
    await prisma.assessment.create({ data });
  }

  revalidatePath("/admin/assessments");
  revalidatePath("/instructor/assessments");
  revalidatePath("/student/assessments");
  revalidatePath("/student/dashboard");
  redirect(user.role === "INSTRUCTOR" ? "/instructor/assessments" : "/admin/assessments");
}

export async function deleteAssessmentAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "MANAGER", "INSTRUCTOR"]);
  const id = required(formData, "id");

  const assessment = await prisma.assessment.findUnique({
    where: { id },
    include: {
      course: { select: { instructorId: true } },
      _count: { select: { submissions: true } }
    }
  });

  if (!assessment) {
    throw new Error("Assessment not found.");
  }

  if (user.role === "INSTRUCTOR" && assessment.createdById !== user.id) {
    throw new Error("You can only delete assessments you created.");
  }

  if (assessment._count.submissions > 0) {
    throw new Error("This assessment has student submissions and cannot be deleted.");
  }

  await prisma.$transaction([
    prisma.assessmentOption.deleteMany({ where: { question: { assessmentId: id } } }),
    prisma.assessmentQuestion.deleteMany({ where: { assessmentId: id } }),
    prisma.assessment.delete({ where: { id } })
  ]);

  revalidatePath("/admin/assessments");
  revalidatePath("/instructor/assessments");
  revalidatePath("/student/assessments");
  revalidatePath("/student/dashboard");
}

export async function submitAssessmentAction(formData: FormData) {
  const user = await requireUser(["STUDENT"]);
  const assessmentId = required(formData, "assessmentId");

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: {
      course: {
        include: {
          enrollments: { where: { studentId: user.id, status: "ACTIVE" } }
        }
      },
      questions: {
        orderBy: { order: "asc" },
        include: { options: { orderBy: { order: "asc" } } }
      }
    }
  });

  if (
    !assessment ||
    assessment.status !== "OPEN" ||
    assessment.dueDate < new Date() ||
    !assessment.course.enrollments.length
  ) {
    throw new Error("Assessment is not available to this student.");
  }

  const totalPoints = assessment.questions.reduce((total, question) => total + question.points, 0);
  let score = 0;

  const answers = assessment.questions.map((question) => {
    const optionId = required(formData, `question_${question.id}`);
    const selectedOption = question.options.find((option) => option.id === optionId);

    if (!selectedOption) {
      throw new Error("Invalid answer selected.");
    }

    const pointsAwarded = selectedOption.isCorrect ? question.points : 0;
    score += pointsAwarded;

    return {
      questionId: question.id,
      optionId,
      isCorrect: selectedOption.isCorrect,
      pointsAwarded
    };
  });

  await prisma.$transaction(async (tx) => {
    const submission = await tx.submission.upsert({
      where: {
        assessmentId_studentId: {
          assessmentId,
          studentId: user.id
        }
      },
      update: {
        status: SubmissionStatus.GRADED,
        score,
        totalPoints,
        studentName: user.name,
        studentUserId: user.userId || user.username,
        submittedAt: new Date()
      },
      create: {
        assessmentId,
        studentId: user.id,
        studentName: user.name,
        studentUserId: user.userId || user.username,
        status: SubmissionStatus.GRADED,
        score,
        totalPoints,
        submittedAt: new Date()
      }
    });

    await tx.submissionAnswer.deleteMany({ where: { submissionId: submission.id } });
    await tx.submissionAnswer.createMany({
      data: answers.map((answer) => ({
        submissionId: submission.id,
        ...answer
      }))
    });
  });

  revalidatePath("/student/assessments");
  revalidatePath("/student/dashboard");
  revalidatePath("/admin/assessments");
  revalidatePath("/instructor/assessments");
}
