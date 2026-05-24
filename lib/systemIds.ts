import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const idPrefixes = {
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
  REPORT: "RPT",
  COURSE_CONTENT: "CNT",
  LESSON: "LES",
  QUESTION: "QUE",
  OPTION: "OPT",
  SUBMISSION: "SUB",
  SUBMISSION_ANSWER: "ANS",
  MANAGER_APPROVAL: "APR",
  POST: "PST"
} as const;

type Prefix = typeof idPrefixes[keyof typeof idPrefixes];
type Tx = Prisma.TransactionClient;

export function prefixForRole(role: Role) {
  return idPrefixes[role];
}

export function formatSystemId(prefix: Prefix | string, value: number) {
  return `${prefix}-${value}`;
}

export async function nextSystemId(prefix: Prefix | string, tx?: Tx) {
  const client = tx || prisma;
  const counter = await client.systemCounter.upsert({
    where: { prefix },
    update: { nextValue: { increment: 1 } },
    create: { prefix, nextValue: 10002 },
    select: { nextValue: true }
  });
  return formatSystemId(prefix, counter.nextValue - 1);
}
