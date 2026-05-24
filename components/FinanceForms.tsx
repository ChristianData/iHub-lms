"use client";

import { useState } from "react";
import { createCashInAction, createExpenseRequestAction } from "@/app/admin/finance/actions";

type Option = { id: string; label: string };

export function CashInForm({ cohorts, courses }: { cohorts: Option[]; courses: Option[] }) {
  const [purpose, setPurpose] = useState("TRAINING");

  return (
    <form action={createCashInAction} className="card form-grid">
      <h2>Record Cash In</h2>
      <label>Currency <span className="required-mark">*</span>
        <select name="currency" required>
          <option value="LD">LD</option>
          <option value="USD">USD</option>
        </select>
      </label>
      <label>Payer <span className="required-mark">*</span><input name="payerName" required /></label>
      <label>Purpose <span className="required-mark">*</span>
        <select name="purpose" required value={purpose} onChange={(event) => setPurpose(event.target.value)}>
          <option value="TRAINING">Training</option>
          <option value="OTHER">Other</option>
        </select>
      </label>
      <label>Amount <span className="required-mark">*</span><input min="0.01" name="amount" required step="0.01" type="number" /></label>
      <label>Amount in words <span className="required-mark">*</span><input name="amountWords" required /></label>
      {purpose === "TRAINING" ? (
        <>
          <label>Cohort <span className="required-mark">*</span>
            <select name="cohortId" required>
              <option value="">Select cohort</option>
              {cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.label}</option>)}
            </select>
          </label>
          <label>Course <span className="required-mark">*</span>
            <select name="courseId" required>
              <option value="">Select course</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
            </select>
          </label>
          <label>Payment type <span className="required-mark">*</span>
            <select name="paymentType" required>
              <option value="FULL_PAYMENT">Full payment</option>
              <option value="PART_PAYMENT">Part payment</option>
            </select>
          </label>
        </>
      ) : null}
      <label className="full-span">Description <span className="required-mark">*</span><textarea name="description" required /></label>
      <button className="button" type="submit">Save Cash In</button>
    </form>
  );
}

export function ExpenseRequestForm({ userName, cohorts }: { userName: string; cohorts: Option[] }) {
  const [purpose, setPurpose] = useState("TRAINING");
  const [items, setItems] = useState([{ id: 1 }]);

  return (
    <form action={createExpenseRequestAction} className="card form-grid">
      <h2>Cash Out / Expense Request</h2>
      <label>Requested by<input value={userName} readOnly /></label>
      <label>Purpose <span className="required-mark">*</span>
        <select name="purpose" required value={purpose} onChange={(event) => setPurpose(event.target.value)}>
          <option value="TRAINING">Training</option>
          <option value="ADMIN">Admin</option>
          <option value="OTHER">Other</option>
        </select>
      </label>
      {purpose === "TRAINING" ? (
        <label>Cohort <span className="required-mark">*</span>
          <select name="cohortId" required>
            <option value="">Select cohort</option>
            {cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.label}</option>)}
          </select>
        </label>
      ) : null}
      <label className="full-span">Description <span className="required-mark">*</span><textarea name="description" required /></label>
      <div className="full-span expense-items">
        <div className="section-heading">
          <h2>Expense items</h2>
          <button className="button secondary compact" type="button" onClick={() => setItems((current) => [...current, { id: Math.max(...current.map((item) => item.id)) + 1 }])}>
            Add Item
          </button>
        </div>
        {items.map((item, index) => (
          <div className="expense-item-row" key={item.id}>
            <input name="itemName" placeholder={`Item ${index + 1}`} required />
            <select name="itemCurrency" required>
              <option value="LD">LD</option>
              <option value="USD">USD</option>
            </select>
            <input min="0.01" name="itemAmount" placeholder="Amount" required step="0.01" type="number" />
            {items.length > 1 ? (
              <button className="button danger compact" type="button" onClick={() => setItems((current) => current.filter((row) => row.id !== item.id))}>
                Remove
              </button>
            ) : null}
          </div>
        ))}
        <p className="form-help">Totals are calculated by currency after submission. Pending requests do not affect cash-out totals.</p>
      </div>
      <button className="button" type="submit">Submit Expense Request</button>
    </form>
  );
}
