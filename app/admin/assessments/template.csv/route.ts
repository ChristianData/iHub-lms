import { prisma } from "@/lib/prisma";

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export async function GET() {
  const courses = await prisma.course.findMany({
    where: { status: "ACTIVE" },
    orderBy: { title: "asc" },
    select: { title: true }
  });
  const sampleCourse = courses[0]?.title || "Python Programming";
  const headers = [
    "Assessment Title",
    "Course",
    "Assessment Type",
    "Start Date",
    "End Date",
    "Question Text",
    "Option A",
    "Option B",
    "Option C",
    "Option D",
    "Correct Option",
    "Points"
  ];
  const sample = [
    "Sample Skills Check",
    sampleCourse,
    "Course",
    "2026-06-01 09:00",
    "2026-06-07 17:00",
    "Which option is correct?",
    "First answer",
    "Second answer",
    "Third answer",
    "Fourth answer",
    "A",
    "5"
  ];
  const body = [headers, sample]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");

  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="ihub-lms-assessment-template.csv"',
      "x-allowed-assessment-courses": ["Baseline", "Midline", "Endline", ...courses.map((course) => course.title)].join(" | ")
    }
  });
}
