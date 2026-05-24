"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { idPrefixes, nextSystemId } from "@/lib/systemIds";
import {
  ExpenseDecision,
  ExpenseStatus,
  FinancePurpose,
  FinanceTransactionType,
  Role,
  TrainingPaymentType
} from "@prisma/client";

const approverRoles: Role[] = [Role.ADMIN, Role.SENIOR_MANAGER];

function required(formData: FormData, key: string) {
  const value = String(formData.get(key) || "").trim();
  if (!value) throw new Error(`${key} is required`);
  return value;
}

function amountValue(value: FormDataEntryValue | null) {
  const amount = Number(String(value || "0"));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Amount must be greater than zero.");
  }
  return amount;
}

function optionalId(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim() || null;
}

export async function createCashInAction(formData: FormData) {
  const user = await requireUser([Role.FINANCE_ADMIN]);
  const purpose = required(formData, "purpose") as FinancePurpose;
  const cohortId = purpose === FinancePurpose.TRAINING ? optionalId(formData, "cohortId") : null;
  const courseId = purpose === FinancePurpose.TRAINING ? optionalId(formData, "courseId") : null;

  if (purpose === FinancePurpose.TRAINING && (!cohortId || !courseId)) {
    throw new Error("Training cash-in requires a cohort and course.");
  }

  const cashIn = await prisma.cashIn.create({
    data: {
      publicId: await nextSystemId(idPrefixes.CASH_IN),
      currency: required(formData, "currency") as "LD" | "USD",
      payerName: required(formData, "payerName"),
      purpose,
      description: required(formData, "description"),
      amount: amountValue(formData.get("amount")),
      amountWords: required(formData, "amountWords"),
      paymentType: purpose === FinancePurpose.TRAINING
        ? (required(formData, "paymentType") as TrainingPaymentType)
        : null,
      cohortId,
      courseId,
      recordedById: user.id
    }
  });

  await prisma.financeTransaction.create({
    data: {
      publicId: await nextSystemId(idPrefixes.FINANCE_TRANSACTION),
      type: FinanceTransactionType.CASH_IN,
      currency: cashIn.currency,
      amount: cashIn.amount,
      purpose: cashIn.purpose,
      description: cashIn.description,
      cohortId: cashIn.cohortId,
      courseId: cashIn.courseId,
      cashInId: cashIn.id,
      createdById: user.id
    }
  });

  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/cash-in");
  redirect("/admin/finance");
}

export async function createExpenseRequestAction(formData: FormData) {
  const user = await requireUser([Role.FINANCE_ADMIN]);
  const purpose = required(formData, "purpose") as FinancePurpose;
  const names = formData.getAll("itemName").map((item) => String(item).trim());
  const currencies = formData.getAll("itemCurrency").map((item) => String(item).trim());
  const amounts = formData.getAll("itemAmount").map((item) => String(item).trim());
  const items = names
    .map((name, index) => ({ name, currency: currencies[index], amount: Number(amounts[index]) }))
    .filter((item) => item.name && item.currency && Number.isFinite(item.amount) && item.amount > 0);

  if (!items.length) {
    throw new Error("Add at least one valid expense item.");
  }

  const request = await prisma.expenseRequest.create({
    data: {
      publicId: await nextSystemId(idPrefixes.EXPENSE_REQUEST),
      purpose,
      description: required(formData, "description"),
      cohortId: purpose === FinancePurpose.TRAINING ? optionalId(formData, "cohortId") : null,
      requestedById: user.id,
      items: {
        create: await Promise.all(
          items.map(async (item) => ({
            publicId: await nextSystemId(idPrefixes.EXPENSE_ITEM),
            itemName: item.name,
            currency: item.currency as "LD" | "USD",
            amount: item.amount
          }))
        )
      }
    }
  });

  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/expenses");
  redirect(`/admin/finance/expenses/${request.id}`);
}

export async function approveExpenseAction(formData: FormData) {
  const user = await requireUser(approverRoles);
  const requestId = required(formData, "requestId");
  const request = await prisma.expenseRequest.findUnique({
    where: { id: requestId },
    include: { approvals: { include: { approver: true } }, items: true }
  });

  if (!request || request.status === ExpenseStatus.APPROVED || request.status === ExpenseStatus.REJECTED) {
    throw new Error("Expense request is not available for approval.");
  }

  if (request.requestedById === user.id) {
    throw new Error("You cannot approve your own expense request.");
  }

  await prisma.expenseApproval.upsert({
    where: { requestId_approverId: { requestId, approverId: user.id } },
    update: { decision: ExpenseDecision.APPROVED, comment: String(formData.get("comment") || "").trim() || null },
    create: {
      publicId: await nextSystemId(idPrefixes.EXPENSE_APPROVAL),
      requestId,
      approverId: user.id,
      decision: ExpenseDecision.APPROVED,
      comment: String(formData.get("comment") || "").trim() || null
    }
  });

  const approvals = await prisma.expenseApproval.findMany({
    where: { requestId, decision: ExpenseDecision.APPROVED },
    include: { approver: { select: { role: true } } }
  });
  const validApprovals = approvals.filter((approval) => approverRoles.includes(approval.approver.role));
  const seniorApprovals = validApprovals.filter((approval) => approval.approver.role === Role.SENIOR_MANAGER);
  const nextStatus = validApprovals.length >= 2 && seniorApprovals.length >= 1
    ? ExpenseStatus.APPROVED
    : ExpenseStatus.PARTIALLY_APPROVED;

  await prisma.expenseRequest.update({ where: { id: requestId }, data: { status: nextStatus } });

  if (nextStatus === ExpenseStatus.APPROVED) {
    const existing = await prisma.financeTransaction.count({ where: { expenseRequestId: requestId } });
    if (!existing) {
      await prisma.financeTransaction.createMany({
        data: await Promise.all(
          request.items.map(async (item) => ({
            publicId: await nextSystemId(idPrefixes.FINANCE_TRANSACTION),
            type: FinanceTransactionType.CASH_OUT,
            currency: item.currency,
            amount: item.amount,
            purpose: request.purpose,
            description: item.itemName,
            cohortId: request.cohortId,
            expenseRequestId: request.id,
            createdById: user.id
          }))
        )
      });
    }
  }

  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/expenses");
  revalidatePath(`/admin/finance/expenses/${requestId}`);
}

export async function rejectExpenseAction(formData: FormData) {
  const user = await requireUser(approverRoles);
  const requestId = required(formData, "requestId");
  const reason = required(formData, "reason");
  const request = await prisma.expenseRequest.findUnique({ where: { id: requestId }, select: { requestedById: true } });

  if (!request) throw new Error("Expense request not found.");
  if (request.requestedById === user.id) throw new Error("You cannot reject your own expense request.");

  await prisma.expenseApproval.upsert({
    where: { requestId_approverId: { requestId, approverId: user.id } },
    update: { decision: ExpenseDecision.REJECTED, comment: reason },
    create: {
      publicId: await nextSystemId(idPrefixes.EXPENSE_APPROVAL),
      requestId,
      approverId: user.id,
      decision: ExpenseDecision.REJECTED,
      comment: reason
    }
  });
  await prisma.expenseRequest.update({
    where: { id: requestId },
    data: { status: ExpenseStatus.REJECTED, rejectionReason: reason }
  });

  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/expenses");
  revalidatePath(`/admin/finance/expenses/${requestId}`);
}
