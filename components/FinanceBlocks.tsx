import Link from "next/link";

type Breakdown = Map<string, number | { in: number; out: number }>;

export function FinanceBreakdown({ title, data }: { title: string; data: Breakdown }) {
  return (
    <article className="card table-card">
      <h2>{title}</h2>
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th>Income</th>
            <th>Expense</th>
          </tr>
        </thead>
        <tbody>
          {Array.from(data.entries()).map(([label, value]) => {
            const income = typeof value === "number" ? value : value.in;
            const expense = typeof value === "number" ? 0 : value.out;
            return (
              <tr key={label}>
                <td>{label}</td>
                <td>{income.toLocaleString()}</td>
                <td>{expense.toLocaleString()}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </article>
  );
}

export function FinanceActions({ canRecord }: { canRecord: boolean }) {
  return (
    <div className="action-strip">
      {canRecord ? <Link className="button" href="/admin/finance/cash-in">Cash In</Link> : null}
      {canRecord ? <Link className="button secondary" href="/admin/finance/expenses/new">Cash Out / Expense Request</Link> : null}
      <Link className="button secondary" href="/admin/finance/reports">Print Finance Report</Link>
      <Link className="button secondary" href="/admin/finance/reports?type=statement">Print Financial Statement</Link>
    </div>
  );
}
