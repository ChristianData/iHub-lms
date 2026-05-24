import type { FinanceCurrency, FinancePurpose, FinanceTransactionType } from "@prisma/client";

export type FinanceFilters = {
  currency?: string;
  cohort?: string;
  course?: string;
  month?: string;
  year?: string;
};

export function financeWhere(filters: FinanceFilters) {
  const createdAt =
    filters.year || filters.month
      ? {
          gte: new Date(Number(filters.year || new Date().getFullYear()), filters.month ? Number(filters.month) - 1 : 0, 1),
          lt: new Date(Number(filters.year || new Date().getFullYear()) + (filters.month ? 0 : 1), filters.month ? Number(filters.month) : 0, 1)
        }
      : undefined;

  return {
    ...(filters.currency && filters.currency !== "ALL" ? { currency: filters.currency as FinanceCurrency } : {}),
    ...(filters.cohort ? { cohortId: filters.cohort } : {}),
    ...(filters.course ? { courseId: filters.course } : {}),
    ...(createdAt ? { createdAt } : {})
  };
}

export function money(amount: unknown) {
  return Number(amount || 0);
}

export function summarizeTransactions(
  transactions: Array<{
    type: FinanceTransactionType;
    currency: FinanceCurrency;
    amount: unknown;
    purpose: FinancePurpose;
    cohort?: { name: string } | null;
    course?: { title: string } | null;
    createdAt: Date;
  }>
) {
  const totalIn = { LD: 0, USD: 0 };
  const totalOut = { LD: 0, USD: 0 };
  const byPurpose = new Map<string, { in: number; out: number }>();
  const byCohort = new Map<string, { in: number; out: number }>();
  const byCourse = new Map<string, { in: number; out: number }>();
  const byMonth = new Map<string, { in: number; out: number }>();
  const byYear = new Map<string, { in: number; out: number }>();

  transactions.forEach((transaction) => {
    const value = money(transaction.amount);
    const isIn = transaction.type === "CASH_IN";
    const currencyTotals = isIn ? totalIn : totalOut;
    currencyTotals[transaction.currency] += value;
    const purposeTotals = byPurpose.get(transaction.purpose) || { in: 0, out: 0 };
    purposeTotals[isIn ? "in" : "out"] += value;
    byPurpose.set(transaction.purpose, purposeTotals);

    const cohortName = transaction.cohort?.name || "Unassigned";
    const cohortTotals = byCohort.get(cohortName) || { in: 0, out: 0 };
    cohortTotals[isIn ? "in" : "out"] += value;
    byCohort.set(cohortName, cohortTotals);

    if (transaction.course?.title) {
      const courseTotals = byCourse.get(transaction.course.title) || { in: 0, out: 0 };
      courseTotals[isIn ? "in" : "out"] += value;
      byCourse.set(transaction.course.title, courseTotals);
    }

    const month = `${transaction.createdAt.getFullYear()}-${String(transaction.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const year = String(transaction.createdAt.getFullYear());
    const monthTotals = byMonth.get(month) || { in: 0, out: 0 };
    const yearTotals = byYear.get(year) || { in: 0, out: 0 };
    monthTotals[isIn ? "in" : "out"] += value;
    yearTotals[isIn ? "in" : "out"] += value;
    byMonth.set(month, monthTotals);
    byYear.set(year, yearTotals);
  });

  return { totalIn, totalOut, byPurpose, byCohort, byCourse, byMonth, byYear };
}
