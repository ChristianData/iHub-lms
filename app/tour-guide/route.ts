import { NextResponse } from "next/server";
import { roleLabels, type UserRole } from "@/lib/auth";
import { requireUser } from "@/lib/session";

function pdfEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

const roleGuides: Record<UserRole, string[]> = {
  admin: [
    "Dashboard: review institution totals, recent posts, assessments, attendance, and system activity.",
    "Users: open Users, choose a role card, then view, add, edit, or delete accounts. Usernames are read-only after creation.",
    "Cohorts and Courses: create cohorts, assign courses, edit active status manually, and manage course records.",
    "Assessments and Attendance: review completion, instructor sessions, scores, and pending learners.",
    "Finance: review financial summaries, approve expense requests, and print finance reports.",
    "Tip: Use the top menu for Broadcasts, My Profile, and this Download Tour guide."
  ],
  senior_manager: [
    "Dashboard: use Admin-like overview tools for operations and reporting.",
    "Users: manage allowed roles, but do not create restricted Admin or Senior Manager accounts.",
    "Approvals: review add/drop requests and manager approvals.",
    "Finance: review finance summaries, approve valid expense requests, and print statements.",
    "Tip: Expense approval requires two valid approvals with at least one Senior Manager."
  ],
  finance_admin: [
    "Dashboard and Manager tools: use Manager-level course, cohort, student, attendance, and assessment views.",
    "Finance Dashboard: review cash-in, cash-out, balance, and breakdowns by cohort, course, month, year, and purpose.",
    "Cash In: record LD or USD payments. For training payments, select cohort, course, and payment type.",
    "Cash Out / Expense Request: submit itemized requests. Pending requests do not affect cash-out totals.",
    "Reports: print finance summaries and statements. Finance Admin cannot approve expenses or create Finance Admin users."
  ],
  manager: [
    "Dashboard: review operations and institution activity.",
    "Users: manage instructors and students only.",
    "Courses and Cohorts: manage operational course and cohort information.",
    "Reports: open student and assessment reports from their pages.",
    "Tip: Instructor deletion requests may require Admin approval."
  ],
  instructor: [
    "Dashboard: review assigned courses, assessments, attendance, and recent posts.",
    "Courses: view and edit assigned course content, including PDFs and links.",
    "Attendance: record Present or Absent per session for enrolled students.",
    "Assessments: create draft or published multiple-choice assessments and track submissions.",
    "Broadcasts: post course-specific announcements for enrolled students."
  ],
  student: [
    "Dashboard: review enrolled courses, recent posts, scores, and assessment status.",
    "Courses: view enrolled courses and request add/drop changes where enabled.",
    "Assessments: take open assessments and view completed scores.",
    "Messages and Broadcasts: read Admin announcements and course posts.",
    "Profile: update contact details, education details, photo, and password."
  ]
};

function buildPdf(lines: string[], title: string) {
  const contentLines = [
    "BT",
    "/F1 20 Tf 54 760 Td (Innovations Hub Liberia) Tj",
    "/F1 16 Tf 0 -32 Td (iHub LMS Role Tour Guide) Tj",
    `/F1 14 Tf 0 -28 Td (${pdfEscape(title)}) Tj`,
    "/F1 10 Tf 0 -28 Td (Brand colors: White, Gold, and Black. Use this guide as a beginner-friendly tour of your account.) Tj",
    "/F1 12 Tf 0 -34 Td (Step-by-step guide:) Tj",
    ...lines.flatMap((line, index) => [
      `/F1 10 Tf 0 -24 Td (${pdfEscape(`${index + 1}. ${line}`)}) Tj`
    ]),
    "/F1 12 Tf 0 -34 Td (Annotated interface map:) Tj",
    "/F1 10 Tf 0 -22 Td (Top bar -> Download Tour, Broadcasts, My Profile, Logout) Tj",
    "/F1 10 Tf 0 -18 Td (Left sidebar -> Dashboard, Users/Courses/Cohorts/Finance based on your role) Tj",
    "/F1 10 Tf 0 -18 Td (Main content -> Cards, tables, forms, filters, reports, and action buttons) Tj",
    "/F1 10 Tf 0 -28 Td (Support: Contact Innovations Hub Liberia administration for account or permission help.) Tj",
    "ET"
  ].join("\n");
  const stream = contentLines;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

export async function GET() {
  const user = await requireUser();
  const role = user.role.toLowerCase() as UserRole;
  const title = `${roleLabels[role]} Guide`;
  const pdf = buildPdf(roleGuides[role], title);

  return new NextResponse(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ihub-lms-${role}-tour-guide.pdf"`
    }
  });
}
