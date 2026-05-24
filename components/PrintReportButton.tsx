"use client";

export function PrintReportButton({ label = "Download PDF" }: { label?: string }) {
  return (
    <button className="button" type="button" onClick={() => window.print()}>
      {label}
    </button>
  );
}
