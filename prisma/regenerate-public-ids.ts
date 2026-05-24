import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

const prefixes = {
  ADMIN: "ADM",
  SENIOR_MANAGER: "SMG",
  FINANCE_ADMIN: "FIN",
  MANAGER: "MGN",
  INSTRUCTOR: "INT",
  STUDENT: "STU",
  COURSE: "CRS",
  COHORT: "COH",
  COHORT_STUDENT: "CMS",
  ASSESSMENT: "ASM",
  ATTENDANCE_SESSION: "ATT",
  ATTENDANCE_RECORD: "ATR",
  EXPENSE_REQUEST: "REQ",
  EXPENSE_ITEM: "EXP",
  EXPENSE_APPROVAL: "EAP",
  CASH_IN: "CIN",
  FINANCE_TRANSACTION: "EXP",
  BROADCAST: "PST",
  BROADCAST_READ: "MSG",
  COURSE_REQUEST: "ADR",
  ENROLLMENT: "ENR",
  COURSE_CONTENT: "CNT",
  LESSON: "LES",
  QUESTION: "QUE",
  OPTION: "OPT",
  SUBMISSION: "SUB",
  SUBMISSION_ANSWER: "ANS",
  MANAGER_APPROVAL: "APR",
  POST: "PST",
  REPORT: "RPT"
} as const;

const rolePrefixes: Record<Role, string> = {
  ADMIN: prefixes.ADMIN,
  SENIOR_MANAGER: prefixes.SENIOR_MANAGER,
  FINANCE_ADMIN: prefixes.FINANCE_ADMIN,
  MANAGER: prefixes.MANAGER,
  INSTRUCTOR: prefixes.INSTRUCTOR,
  STUDENT: prefixes.STUDENT
};

const publicIdModels = [
  { model: "course", prefix: prefixes.COURSE, label: "Courses" },
  { model: "cohort", prefix: prefixes.COHORT, label: "Cohorts" },
  { model: "cohortStudent", prefix: prefixes.COHORT_STUDENT, label: "Cohort memberships" },
  { model: "assessment", prefix: prefixes.ASSESSMENT, label: "Assessments" },
  { model: "attendanceSession", prefix: prefixes.ATTENDANCE_SESSION, label: "Attendance sessions" },
  { model: "attendanceRecord", prefix: prefixes.ATTENDANCE_RECORD, label: "Attendance records" },
  { model: "expenseRequest", prefix: prefixes.EXPENSE_REQUEST, label: "Expense requests" },
  { model: "expenseItem", prefix: prefixes.EXPENSE_ITEM, label: "Expense items" },
  { model: "expenseApproval", prefix: prefixes.EXPENSE_APPROVAL, label: "Expense approvals" },
  { model: "cashIn", prefix: prefixes.CASH_IN, label: "Cash in records" },
  { model: "financeTransaction", prefix: prefixes.FINANCE_TRANSACTION, label: "Financial transactions" },
  { model: "broadcast", prefix: prefixes.BROADCAST, label: "Broadcast posts" },
  { model: "broadcastRead", prefix: prefixes.BROADCAST_READ, label: "Messages/read receipts" },
  { model: "courseRequest", prefix: prefixes.COURSE_REQUEST, label: "Add/drop requests" },
  { model: "enrollment", prefix: prefixes.ENROLLMENT, label: "Enrollments" },
  { model: "courseContent", prefix: prefixes.COURSE_CONTENT, label: "Course materials" },
  { model: "lesson", prefix: prefixes.LESSON, label: "Lessons" },
  { model: "assessmentQuestion", prefix: prefixes.QUESTION, label: "Assessment questions" },
  { model: "assessmentOption", prefix: prefixes.OPTION, label: "Assessment options" },
  { model: "submission", prefix: prefixes.SUBMISSION, label: "Assessment submissions" },
  { model: "submissionAnswer", prefix: prefixes.SUBMISSION_ANSWER, label: "Submission answers" },
  { model: "managerApprovalRequest", prefix: prefixes.MANAGER_APPROVAL, label: "Manager approvals" },
  { model: "post", prefix: prefixes.POST, label: "Public posts" }
] as const;

type Summary = Record<string, number>;

function formatSystemId(prefix: string, value: number) {
  return `${prefix}-${value}`;
}

async function resetUserIds(summary: Summary, nextByPrefix: Map<string, number>) {
  for (const [role, prefix] of Object.entries(rolePrefixes) as [Role, string][]) {
    await prisma.user.updateMany({ where: { role }, data: { userId: null } });
    const users = await prisma.user.findMany({
      where: { role },
      select: { id: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }]
    });

    for (const user of users) {
      const next = nextByPrefix.get(prefix) ?? 10001;
      await prisma.user.update({
        where: { id: user.id },
        data: { userId: formatSystemId(prefix, next) }
      });
      nextByPrefix.set(prefix, next + 1);
    }

    summary[`${role.toLowerCase()} users`] = users.length;
  }
}

async function resetModelPublicIds(summary: Summary, nextByPrefix: Map<string, number>) {
  const db = prisma as unknown as Record<string, any>;

  for (const item of publicIdModels) {
    const model = db[item.model];
    await model.updateMany({ data: { publicId: null } });
    const records = await model.findMany({
      select: { id: true },
      orderBy: { id: "asc" }
    });

    for (const record of records) {
      const next = nextByPrefix.get(item.prefix) ?? 10001;
      await model.update({
        where: { id: record.id },
        data: { publicId: formatSystemId(item.prefix, next) }
      });
      nextByPrefix.set(item.prefix, next + 1);
    }

    summary[item.label] = records.length;
  }
}

async function syncCounters(nextByPrefix: Map<string, number>) {
  const allPrefixes = new Set<string>(Object.values(prefixes));

  for (const prefix of Array.from(allPrefixes)) {
    const nextValue = nextByPrefix.get(prefix) ?? 10001;
    await prisma.systemCounter.upsert({
      where: { prefix },
      update: { nextValue },
      create: { prefix, nextValue }
    });
  }
}

async function main() {
  const summary: Summary = {};
  const nextByPrefix = new Map<string, number>();

  await resetUserIds(summary, nextByPrefix);
  await resetModelPublicIds(summary, nextByPrefix);
  await syncCounters(nextByPrefix);

  console.log("Public ID regeneration complete.");
  console.log(`Students updated: ${summary["student users"] ?? 0}`);
  console.log(`Instructors updated: ${summary["instructor users"] ?? 0}`);
  console.log(`Managers updated: ${summary["manager users"] ?? 0}`);
  console.log(`Senior Managers updated: ${summary["senior_manager users"] ?? 0}`);
  console.log(`Finance Admins updated: ${summary["finance_admin users"] ?? 0}`);
  console.log(`Admins updated: ${summary["admin users"] ?? 0}`);
  console.log(`Courses updated: ${summary.Courses ?? 0}`);
  console.log(`Cohorts updated: ${summary.Cohorts ?? 0}`);
  console.log(`Assessments updated: ${summary.Assessments ?? 0}`);
  console.log(`Expense requests updated: ${summary["Expense requests"] ?? 0}`);
  console.log(`Enrollments updated: ${summary.Enrollments ?? 0}`);
  console.log(`Broadcasts/posts updated: ${(summary["Broadcast posts"] ?? 0) + (summary["Public posts"] ?? 0)}`);
  console.log("Failures/warnings: 0");
}

main()
  .catch((error) => {
    console.error("Public ID regeneration failed.");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
