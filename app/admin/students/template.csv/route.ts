export async function GET() {
  const header = "Full Name,Email,Gender,Contact Number,Country of Residence,City/State/Province,Current Level of Education,Course Applied For,Username,Password\n";
  return new Response(header, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="ihub-lms-student-template.csv"'
    }
  });
}
