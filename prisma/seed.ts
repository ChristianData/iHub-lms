import {
  AssessmentStatus,
  AttendanceStatus,
  BroadcastStatus,
  EnrollmentStatus,
  PaymentStatus,
  PrismaClient,
  Role,
  SubmissionStatus
} from "@prisma/client";
import { initialCourseCatalog } from "../lib/initialCatalog";
import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();

function usernameEmail(username: string) {
  return `${username.toLowerCase()}@instructor.ihublms.local`;
}

function courseDescription(title: string) {
  return `${title} training delivered through Innovations Hub Liberia's practical, instructor-led skills development model.`;
}

async function main() {
  await prisma.submissionAnswer.deleteMany();
  await prisma.assessmentOption.deleteMany();
  await prisma.assessmentQuestion.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.attendanceSession.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.courseContent.deleteMany();
  await prisma.broadcastRead.deleteMany();
  await prisma.courseRequest.deleteMany();
  await prisma.managerApprovalRequest.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.broadcast.deleteMany();
  await prisma.post.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      userId: "ADM-0001",
      name: "Christian Doe",
      email: "Christiandoe94@gmail.com",
      username: "program_manager",
      passwordHash: hashPassword("#iHub@1234"),
      role: Role.ADMIN,
      focus: "Program management"
    }
  });

  const instructorByUsername = new Map<string, { id: string }>();
  let instructorIndex = 1;

  for (const item of initialCourseCatalog) {
    if (!instructorByUsername.has(item.instructorUsername)) {
      const instructor = await prisma.user.create({
        data: {
          userId: `INS-${String(instructorIndex).padStart(4, "0")}`,
          name: item.instructorName,
          email: usernameEmail(item.instructorUsername),
          username: item.instructorUsername,
          passwordHash: hashPassword(item.instructorPassword),
          role: Role.INSTRUCTOR,
          focus: item.course,
          mustChangePassword: true
        },
        select: { id: true }
      });

      instructorByUsername.set(item.instructorUsername, instructor);
      instructorIndex += 1;
    }
  }

  const courses = [];

  for (const item of initialCourseCatalog) {
    const course = await prisma.course.create({
      data: {
        code: item.code,
        title: item.course,
        description: courseDescription(item.course),
        status: "ACTIVE",
        initialCoursePassword: item.instructorPassword,
        instructorId: instructorByUsername.get(item.instructorUsername)?.id,
        lessons: {
          create: [
            {
              title: `${item.course} orientation`,
              content: "Course overview, learning goals, tools, expectations, and assessment approach.",
              order: 1
            }
          ]
        }
      }
    });

    courses.push(course);
  }

  const students = await Promise.all(
    [
      ["Grace Kollie", "grace.kollie", "STU-0001", "NPC1", "FULL", "+231 770 100 001"],
      ["Emmanuel Tamba", "emmanuel.tamba", "STU-0002", "NPC1", "PARTIAL", "+231 770 100 002"],
      ["Hawa Siafa", "hawa.siafa", "STU-0003", "NPC2", "FULL", "+231 770 100 003"],
      ["Nathaniel Wesseh", "nathaniel.wesseh", "STU-0004", "NPC2", "PARTIAL", "+231 770 100 004"],
      ["Miatta Bryant", "miatta.bryant", "STU-0005", "NPC3", "FULL", "+231 770 100 005"]
    ].map(([name, username, userId, cohort, paymentStatus, contactNumber]) =>
      prisma.user.create({
        data: {
          name,
          userId,
          email: `${username}@student.innovationshub.lr`,
          username,
          passwordHash: hashPassword("Student@123"),
          role: Role.STUDENT,
          contactNumber,
          paymentStatus: paymentStatus as PaymentStatus,
          cohort,
          mustChangePassword: true
        }
      })
    )
  );

  for (let index = 0; index < students.length; index += 1) {
    const student = students[index];
    const selectedCourses = courses.slice(index, index + 3);

    for (const course of selectedCourses) {
      await prisma.enrollment.create({
        data: {
          studentId: student.id,
          courseId: course.id,
          status: EnrollmentStatus.ACTIVE
        }
      });
    }
  }

  const firstCourse = courses[0];
  const attendanceSession = await prisma.attendanceSession.create({
    data: {
      title: "Week 1: Foundations",
      date: new Date("2026-06-01T09:00:00.000Z"),
      courseId: firstCourse.id
    }
  });

  await Promise.all(
    students.map((student, index) =>
      prisma.attendanceRecord.create({
        data: {
          sessionId: attendanceSession.id,
          studentId: student.id,
          studentName: student.name,
          recordedById: admin.id,
          status: index === 1 ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT
        }
      })
    )
  );

  const firstAssessment = await prisma.assessment.create({
    data: {
      title: `${firstCourse.title} practical project`,
      description: "Complete the first practical assignment and submit your work for instructor review.",
      dueDate: new Date("2026-06-07T23:59:00.000Z"),
      status: AssessmentStatus.OPEN,
      courseId: firstCourse.id,
      createdById: admin.id,
      questions: {
        create: [
          {
            prompt: "What is the main goal of the course orientation?",
            points: 5,
            order: 1,
            options: {
              create: [
                { text: "Understand learning goals and expectations", isCorrect: true, order: 1 },
                { text: "Skip practical assignments", order: 2 },
                { text: "Replace class attendance", order: 3 },
                { text: "Avoid instructor feedback", order: 4 }
              ]
            }
          },
          {
            prompt: "Which habit best supports practical skills development?",
            points: 5,
            order: 2,
            options: {
              create: [
                { text: "Consistent practice and review", isCorrect: true, order: 1 },
                { text: "Only reading announcements", order: 2 },
                { text: "Submitting work without testing it", order: 3 },
                { text: "Missing class sessions", order: 4 }
              ]
            }
          }
        ]
      }
    }
  });

  await Promise.all(
    students.map((student, index) =>
      prisma.submission.create({
        data: {
          assessmentId: firstAssessment.id,
          studentId: student.id,
          studentName: student.name,
          studentUserId: student.userId,
          status: index < 2 ? SubmissionStatus.SUBMITTED : SubmissionStatus.NOT_STARTED,
          score: index < 2 ? 10 : null,
          totalPoints: index < 2 ? 10 : null,
          submittedAt: index < 2 ? new Date("2026-06-03T16:00:00.000Z") : null
        }
      })
    )
  );

  await prisma.assessment.create({
    data: {
      title: `${courses[1].title} skills check`,
      description: "Complete a short applied skills check based on the first week of instruction.",
      dueDate: new Date("2026-06-12T23:59:00.000Z"),
      status: AssessmentStatus.DRAFT,
      courseId: courses[1].id,
      createdById: admin.id
    }
  });

  await prisma.broadcast.createMany({
    data: [
      {
        title: "Campus orientation",
        message: "Orientation begins Monday at 9:00 AM. Please arrive early.",
        audience: "All students",
        status: BroadcastStatus.SCHEDULED,
        authorId: admin.id
      },
      {
        title: "Instructor planning meeting",
        message: "All instructors will meet Friday to review cohort progress.",
        audience: "Instructors",
        status: BroadcastStatus.SENT,
        authorId: admin.id
      }
    ]
  });

  await prisma.post.createMany({
    data: [
      {
        title: "Enroll Now: High School Vacation Computer Training at Innovations Hub Liberia",
        excerpt:
          "Digital literacy is a foundation for entrepreneurship, university study, and career readiness.",
        content:
          "This program builds software confidence, practical problem-solving, and workplace readiness for high school students.",
        published: true,
        authorId: admin.id
      },
      {
        title: "Codes Fellows Program",
        excerpt: "A practical technology learning pathway for young people preparing for a more digital workplace.",
        content: "The Codes Fellows Program supports learners with web and software development skills.",
        published: true,
        authorId: admin.id
      },
      {
        title: "Graphic Design Training",
        excerpt: "A creative training program for young IT enthusiasts and professionals growing their design skills.",
        content: "Participants learn design tools and practical branding workflows.",
        published: true,
        authorId: admin.id
      }
    ]
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
