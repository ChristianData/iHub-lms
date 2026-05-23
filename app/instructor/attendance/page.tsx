import { DashboardLayout } from "@/components/DashboardLayout";
import { AttendanceRecorder, AttendanceRecordsTable } from "@/components/AttendanceRecorder";
import { AttendanceTable, Stats } from "@/components/PageBlocks";
import { getAttendanceRows } from "@/lib/lms";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function InstructorAttendancePage() {
  const user = await requireUser(["INSTRUCTOR"]);
  const [attendance, total, present, sessions, absent, courses, records] = await Promise.all([
    getAttendanceRows({ course: { instructorId: user.id } }),
    prisma.attendanceRecord.count({ where: { session: { course: { instructorId: user.id } } } }),
    prisma.attendanceRecord.count({
      where: { status: "PRESENT", session: { course: { instructorId: user.id } } }
    }),
    prisma.attendanceSession.count({ where: { course: { instructorId: user.id } } }),
    prisma.attendanceRecord.count({
      where: { status: "ABSENT", session: { course: { instructorId: user.id } } }
    }),
    prisma.course.findMany({
      where: { instructorId: user.id },
      orderBy: { code: "asc" },
      include: {
        enrollments: {
          where: { status: "ACTIVE" },
          include: { student: { select: { id: true, name: true, userId: true } } },
          orderBy: { student: { name: "asc" } }
        }
      }
    }),
    prisma.attendanceRecord.findMany({
      where: { session: { course: { instructorId: user.id } } },
      orderBy: { recordedAt: "desc" },
      take: 50,
      include: {
        recordedBy: { select: { name: true } },
        student: { select: { id: true, userId: true } },
        session: { include: { course: { select: { code: true, title: true } } } }
      }
    })
  ]);
  const rate = total ? `${Math.round((present / total) * 100)}%` : "No records";

  return (
    <DashboardLayout
      currentPath="/instructor/attendance"
      role="INSTRUCTOR"
      title="Instructor attendance"
      user={user}
    >
      <h1 className="page-title">Attendance</h1>
      <Stats
        items={[
          { label: "Average rate", value: rate },
          { label: "Sessions", value: sessions },
          { label: "Present", value: present },
          { label: "Absent", value: absent }
        ]}
      />
      <AttendanceRecorder courses={courses} />
      <div style={{ marginTop: 22 }}>
        <h2>Recent attendance records</h2>
        <AttendanceRecordsTable records={records} />
      </div>
      <div style={{ marginTop: 22 }}>
        <h2>Session summary</h2>
      </div>
      <AttendanceTable attendance={attendance} />
    </DashboardLayout>
  );
}
