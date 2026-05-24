"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AssessmentStatus, SubmissionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";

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

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function optionIndex(value: string) {
  const key = normalize(value);
  return ["a", "b", "c", "d"].indexOf(key);
}

export async function createAssessmentAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER", "INSTRUCTOR"]);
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
  const questionCreates = await Promise.all(
    questions.map(async (question, questionIndex) => ({
      publicId: await nextSystemId(idPrefixes.QUESTION),
      prompt: question.prompt,
      points: question.points,
      order: questionIndex + 1,
      options: {
        create: await Promise.all(
          question.options
            .map((text, optionIndex) => ({ text, optionIndex }))
            .filter((option) => option.text)
            .map(async (option) => ({
              publicId: await nextSystemId(idPrefixes.OPTION),
              text: option.text,
              isCorrect: option.optionIndex === question.correctIndex,
              order: option.optionIndex + 1
            }))
        )
      }
    }))
  );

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
        create: questionCreates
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
    await prisma.assessment.create({
      data: {
        publicId: await nextSystemId(idPrefixes.ASSESSMENT),
        ...data
      }
    });
  }

  revalidatePath("/admin/assessments");
  revalidatePath("/instructor/assessments");
  revalidatePath("/student/assessments");
  revalidatePath("/student/dashboard");
  redirect(user.role === "INSTRUCTOR" ? "/instructor/assessments" : "/admin/assessments");
}

export async function deleteAssessmentAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER", "INSTRUCTOR"]);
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

export async function uploadAssessmentCsvAction(formData: FormData) {
  const user = await requireUser(["ADMIN", "SENIOR_MANAGER", "FINANCE_ADMIN", "MANAGER", "INSTRUCTOR"]);
  const file = formData.get("assessmentCsv");

  if (!(file instanceof File) || !file.size) {
    redirect(`/admin/assessments?error=${encodeURIComponent("Upload an assessment CSV file.")}`);
  }

  const rows = parseCsv(await file.text());
  const dataRows = rows.slice(1);
  const errors: string[] = [];
  const courses = await prisma.course.findMany({
    where: {
      status: "ACTIVE",
      ...(user.role === "INSTRUCTOR" ? { instructorId: user.id } : {})
    },
    select: { id: true, title: true }
  });
  const courseByTitle = new Map(courses.map((course) => [normalize(course.title), course]));
  const generalTypes = new Set(["baseline", "midline", "endline"]);
  const grouped = new Map<string, {
    title: string;
    courseValue: string;
    assessmentType: string;
    startDate: Date | null;
    dueDate: Date;
    questions: ParsedQuestion[];
  }>();

  dataRows.forEach((row, index) => {
    const rowNumber = index + 2;
    const [title, courseValue, assessmentType, startDateRaw, endDateRaw, prompt, optionA, optionB, optionC, optionD, correctRaw, pointsRaw] = row;
    const issues: string[] = [];
    const options = [optionA, optionB, optionC, optionD].map((value) => value?.trim() || "").filter(Boolean);
    const correctIndex = optionIndex(correctRaw || "");
    const points = Number(pointsRaw);
    const startDate = startDateRaw ? new Date(startDateRaw) : null;
    const dueDate = endDateRaw ? new Date(endDateRaw) : null;
    const courseKey = normalize(courseValue || "");
    const isGeneral = generalTypes.has(courseKey);

    if (!title) issues.push("Assessment Title is required.");
    if (!courseValue) issues.push("Course is required.");
    if (courseValue && !isGeneral && !courseByTitle.has(courseKey)) issues.push(`Course "${courseValue}" does not match an active course.`);
    if (!prompt) issues.push("Question Text is required.");
    if (options.length < 2) issues.push("At least Option A and Option B are required.");
    if (correctIndex < 0 || correctIndex >= options.length) issues.push("Correct Option must be A, B, C, or D and match a provided option.");
    if (!Number.isFinite(points) || points <= 0) issues.push("Points must be greater than zero.");
    if (!dueDate || Number.isNaN(dueDate.getTime())) issues.push("End Date is required and must be valid.");
    if (startDate && Number.isNaN(startDate.getTime())) issues.push("Start Date must be valid.");
    if (startDate && dueDate && dueDate < startDate) issues.push("End Date cannot be before Start Date.");

    if (issues.length) {
      errors.push(`Line ${rowNumber}: ${issues.join(" ")}`);
      return;
    }

    const key = `${normalize(title)}|${courseKey}|${normalize(assessmentType || "Course")}`;
    const existing = grouped.get(key) || {
      title,
      courseValue,
      assessmentType: assessmentType || "Course",
      startDate,
      dueDate: dueDate as Date,
      questions: []
    };
    existing.questions.push({ prompt, points, correctIndex, options });
    grouped.set(key, existing);
  });

  if (!dataRows.length) errors.push("The uploaded file does not contain assessment rows.");
  if (errors.length) {
    redirect(`/admin/assessments?error=${encodeURIComponent(errors.slice(0, 8).join(" | "))}`);
  }

  let created = 0;
  let questionCount = 0;
  let totalPoints = 0;

  for (const group of Array.from(grouped.values())) {
    const courseKey = normalize(group.courseValue);
    const targetCourses = generalTypes.has(courseKey) ? courses : [courseByTitle.get(courseKey)!];

    for (const course of targetCourses) {
      await prisma.assessment.create({
        data: {
          publicId: await nextSystemId(idPrefixes.ASSESSMENT),
          title: generalTypes.has(courseKey) ? `${group.title} (${group.courseValue})` : group.title,
          description: `${group.assessmentType} assessment imported from CSV.`,
          courseId: course.id,
          startDate: group.startDate,
          dueDate: group.dueDate,
          status: AssessmentStatus.OPEN,
          createdById: user.id,
          questions: {
            create: await Promise.all(
              group.questions.map(async (question, questionIndex) => ({
                publicId: await nextSystemId(idPrefixes.QUESTION),
                prompt: question.prompt,
                points: question.points,
                order: questionIndex + 1,
                options: {
                  create: await Promise.all(
                    question.options.map(async (text, optionIndex) => ({
                      publicId: await nextSystemId(idPrefixes.OPTION),
                      text,
                      isCorrect: optionIndex === question.correctIndex,
                      order: optionIndex + 1
                    }))
                  )
                }
              }))
            )
          }
        }
      });
      created += 1;
      questionCount += group.questions.length;
      totalPoints += group.questions.reduce((sum, question) => sum + question.points, 0);
    }
  }

  revalidatePath("/admin/assessments");
  revalidatePath("/instructor/assessments");
  const success = `Imported ${created} assessment record(s), ${questionCount} questions, ${totalPoints} total points.`;
  redirect(user.role === "INSTRUCTOR" ? `/instructor/assessments?success=${encodeURIComponent(success)}` : `/admin/assessments?success=${encodeURIComponent(success)}`);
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
        publicId: await nextSystemId(idPrefixes.SUBMISSION, tx),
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
      data: await Promise.all(
        answers.map(async (answer) => ({
          publicId: await nextSystemId(idPrefixes.SUBMISSION_ANSWER, tx),
          submissionId: submission.id,
          ...answer
        }))
      )
    });
  });

  revalidatePath("/student/assessments");
  revalidatePath("/student/dashboard");
  revalidatePath("/admin/assessments");
  revalidatePath("/instructor/assessments");
}
