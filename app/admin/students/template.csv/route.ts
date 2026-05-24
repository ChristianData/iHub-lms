import { prisma } from "@/lib/prisma";

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export async function GET() {
  const [courses, cohorts] = await Promise.all([
    prisma.course.findMany({ where: { status: "ACTIVE" }, orderBy: { title: "asc" }, select: { title: true } }),
    prisma.cohort.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { name: true } })
  ]);
  const headers = [
    "Full Name",
    "Email",
    "Gender",
    "Contact Number",
    "Country of Residence",
    "City/State/Province",
    "Current Level of Education",
    "Cohort",
    "Course 1",
    "Course 2",
    "Course 3",
    "Username"
  ];
  const sample = [
    "Sample Student",
    "sample.student@example.com",
    "Female",
    "0777000000",
    "Liberia",
    "Monrovia",
    "Bachelor Degree",
    cohorts[0]?.name || "NCH2",
    courses[0]?.title || "Python Programming",
    courses[1]?.title || "",
    "",
    "sample_student"
  ];
  const body = [headers, sample].map((row) => row.map(csvCell).join(",")).join("\n");

  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="ihub-lms-student-template.csv"',
      "x-active-courses": courses.map((course) => course.title).join(" | "),
      "x-active-cohorts": cohorts.map((cohort) => cohort.name).join(" | ")
    }
  });
}
