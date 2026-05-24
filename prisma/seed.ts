import {
  CohortStudentStatus,
  EnrollmentStatus,
  PaymentStatus,
  PrismaClient,
  Role
} from "@prisma/client";
import { initialCourseCatalog } from "../lib/initialCatalog";
import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();
const defaultPasswordHash = hashPassword("iHub@pass");
const idPrefixes = {
  ADMIN: "ADM",
  SENIOR_MANAGER: "SMG",
  FINANCE_ADMIN: "FIN",
  MANAGER: "MGN",
  INSTRUCTOR: "INT",
  STUDENT: "STU",
  COURSE: "CRS",
  COHORT: "COH",
  COHORT_STUDENT: "CMS",
  ENROLLMENT: "ENR"
} as const;

async function nextSystemId(prefix: string) {
  const counter = await prisma.systemCounter.upsert({
    where: { prefix },
    update: { nextValue: { increment: 1 } },
    create: { prefix, nextValue: 10002 },
    select: { nextValue: true }
  });
  return `${prefix}-${counter.nextValue - 1}`;
}

function prefixForRole(role: Role) {
  return idPrefixes[role];
}

function usernameEmail(username: string, role: string) {
  return `${username.toLowerCase()}@${role}.ihublms.local`;
}

function courseDescription(title: string) {
  return `${title} training delivered through Innovations Hub Liberia's practical, instructor-led skills development model.`;
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

async function ensureInstructors() {
  const instructorByUsername = new Map<string, string>();
  let index = 1;

  for (const item of initialCourseCatalog) {
    if (!instructorByUsername.has(item.instructorUsername)) {
      const instructor = await prisma.user.upsert({
        where: { username: item.instructorUsername },
        update: {
          name: item.instructorName,
          email: usernameEmail(item.instructorUsername, "instructor"),
          role: Role.INSTRUCTOR,
          focus: item.course
        },
        create: {
          userId: await nextSystemId(idPrefixes.INSTRUCTOR),
          name: item.instructorName,
          email: usernameEmail(item.instructorUsername, "instructor"),
          username: item.instructorUsername,
          passwordHash: defaultPasswordHash,
          role: Role.INSTRUCTOR,
          focus: item.course,
          mustChangePassword: true
        },
        select: { id: true }
      });

      instructorByUsername.set(item.instructorUsername, instructor.id);
      index += 1;
    }
  }

  return instructorByUsername;
}

async function ensureCourses(instructorByUsername: Map<string, string>) {
  const courses = [];

  for (const item of initialCourseCatalog) {
    const course = await prisma.course.upsert({
      where: { code: item.code },
      update: {
        title: item.course,
        description: courseDescription(item.course),
        status: "ACTIVE",
        initialCoursePassword: item.instructorPassword,
        instructorId: instructorByUsername.get(item.instructorUsername) || null
      },
      create: {
        publicId: await nextSystemId(idPrefixes.COURSE),
        code: item.code,
        title: item.course,
        description: courseDescription(item.course),
        status: "ACTIVE",
        initialCoursePassword: item.instructorPassword,
        instructorId: instructorByUsername.get(item.instructorUsername) || null,
        lessons: {
          create: {
            title: `${item.course} orientation`,
            content: "Course overview, learning goals, tools, expectations, and assessment approach.",
            order: 1
          }
        }
      }
    });
    courses.push(course);
  }

  return courses;
}

async function ensureManagers() {
  const managers = [
    { name: "Philip", username: "philip_manager" },
    { name: "Emmanuel", username: "emmanuel_manager" }
  ];

  for (const manager of managers) {
    await prisma.user.upsert({
      where: { username: manager.username },
      update: {
        name: manager.name,
        role: Role.MANAGER,
        passwordHash: defaultPasswordHash,
        mustChangePassword: true
      },
      create: {
        userId: await nextSystemId(idPrefixes.MANAGER),
        name: manager.name,
        email: usernameEmail(manager.username, "manager"),
        username: manager.username,
        passwordHash: defaultPasswordHash,
        role: Role.MANAGER,
        mustChangePassword: true
      }
    });
  }

  return managers.length;
}

async function ensureFinanceRoles() {
  const users = [
    { name: "Senior Manager", username: "senior_manager", role: Role.SENIOR_MANAGER },
    { name: "Finance Admin", username: "finance_admin", role: Role.FINANCE_ADMIN },
    { name: "Senior Manager One", username: "seniormanager1", role: Role.SENIOR_MANAGER },
    { name: "Senior Manager Two", username: "seniormanager2", role: Role.SENIOR_MANAGER },
    { name: "Finance Admin One", username: "financeadmin1", role: Role.FINANCE_ADMIN }
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: {
        name: user.name,
        role: user.role,
        passwordHash: defaultPasswordHash,
        mustChangePassword: true
      },
      create: {
        userId: await nextSystemId(prefixForRole(user.role)),
        name: user.name,
        email: usernameEmail(user.username, "finance"),
        username: user.username,
        passwordHash: defaultPasswordHash,
        role: user.role,
        mustChangePassword: true
      }
    });
  }

  return users.length;
}

async function ensureCohorts(courses: Array<{ id: string }>) {
  const today = new Date();
  const npc1 = await prisma.cohort.upsert({
    where: { name: "NPC1" },
    update: { isActive: true },
    create: { publicId: await nextSystemId(idPrefixes.COHORT), name: "NPC1", startDate: today, endDate: addMonths(today, 3), isActive: true }
  });
  const nch2 = await prisma.cohort.upsert({
    where: { name: "NCH2" },
    update: { isActive: true },
    create: { publicId: await nextSystemId(idPrefixes.COHORT), name: "NCH2", startDate: today, endDate: addMonths(today, 3), isActive: true }
  });

  await prisma.cohortCourse.deleteMany({ where: { cohortId: nch2.id } });
  await prisma.cohortCourse.createMany({
    data: courses.slice(0, 6).map((course) => ({ cohortId: nch2.id, courseId: course.id })),
    skipDuplicates: true
  });

  await prisma.cohortCourse.createMany({
    data: courses.map((course) => ({ cohortId: npc1.id, courseId: course.id })),
    skipDuplicates: true
  });

  return { npc1, nch2, nch2CourseIds: courses.slice(0, 6).map((course) => course.id) };
}

async function ensureTestStudents() {
  const students = [];
  const names = [
    "Alicia Johnson", "Benetta Morris", "Caleb Kollie", "Diana Peters", "Eric Tamba",
    "Fatu Kamara", "George Konneh", "Hannah Toe", "Isaac Wesseh", "Janet Gaye",
    "Korto Bryant", "Leroy Mensah", "Martha Sumo", "Nathan Sayeh", "Oretha Cooper",
    "Patience Freeman", "Quincy Vambo", "Rebecca Siafa", "Samuel Kpadeh", "Theresa Bility",
    "Uriah Nyumah", "Victoria Kromah", "William Jallah", "Yassah Moore", "Zubah Sheriff",
    "Abigail Karnga", "Boakai Howe", "Cecelia Dolo", "Daniel Paye", "Esther Flomo"
  ];

  for (let index = 0; index < names.length; index += 1) {
    const number = index + 1;
    const username = `test_student_${String(number).padStart(2, "0")}`;
    const student = await prisma.user.upsert({
      where: { username },
      update: {
        name: names[index],
        passwordHash: defaultPasswordHash,
        mustChangePassword: true,
        role: Role.STUDENT
      },
      create: {
        userId: await nextSystemId(idPrefixes.STUDENT),
        name: names[index],
        email: `${username}@student.ihublms.local`,
        username,
        passwordHash: defaultPasswordHash,
        role: Role.STUDENT,
        contactNumber: `+231 770 20 ${String(number).padStart(3, "0")}`,
        gender: number % 3 === 0 ? "Female" : "Male",
        country: "Liberia",
        city: number % 2 === 0 ? "Paynesville" : "Monrovia",
        educationLevel: number % 2 === 0 ? "Bachelor Degree" : "High School",
        paymentStatus: number % 4 === 0 ? PaymentStatus.PARTIAL : PaymentStatus.FULL,
        mustChangePassword: true
      }
    });
    students.push(student);
  }

  return students;
}

async function assignStudents(
  students: Array<{ id: string }>,
  courses: Array<{ id: string }>,
  npc1: { id: string; name: string },
  nch2: { id: string; name: string },
  nch2CourseIds: string[]
) {
  let enrolled = 0;
  const courseCounts = new Map(courses.map((course) => [course.id, 0]));
  const desiredCourseCounts = courses.length * 6 <= students.length * 3
    ? Array.from({ length: students.length }, (_, index) => (index % 6 === 0 ? 1 : index % 5 === 0 ? 2 : 3))
    : Array.from({ length: students.length }, () => 3);

  for (let index = 0; index < students.length; index += 1) {
    const student = students[index];
    const cohort = index < 20 ? nch2 : npc1;
    const pool = index < 20 ? courses.filter((course) => nch2CourseIds.includes(course.id)) : courses;
    const selected = [...pool]
      .sort((a, b) => (courseCounts.get(a.id) || 0) - (courseCounts.get(b.id) || 0))
      .slice(0, desiredCourseCounts[index]);

    await prisma.user.update({
      where: { id: student.id },
      data: { cohortId: cohort.id, cohort: cohort.name }
    });
    await prisma.cohortStudent.upsert({
      where: { cohortId_studentId: { cohortId: cohort.id, studentId: student.id } },
      update: {},
      create: {
        publicId: await nextSystemId(idPrefixes.COHORT_STUDENT),
        cohortId: cohort.id,
        studentId: student.id,
        status: CohortStudentStatus.PENDING
      }
    });
    await prisma.enrollment.deleteMany({ where: { studentId: student.id } });
    await prisma.enrollment.createMany({
      data: await Promise.all(
        selected.map(async (course) => {
          courseCounts.set(course.id, (courseCounts.get(course.id) || 0) + 1);
          return {
            publicId: await nextSystemId(idPrefixes.ENROLLMENT),
            studentId: student.id,
            courseId: course.id,
            status: EnrollmentStatus.ACTIVE
          };
        })
      ),
      skipDuplicates: true
    });
    enrolled += selected.length;
  }

  return { enrolled, minimumCourseCount: Math.min(...Array.from(courseCounts.values())) };
}

async function balanceInstructorAssignments() {
  const [courses, instructors] = await Promise.all([
    prisma.course.findMany({ where: { status: "ACTIVE" }, orderBy: { title: "asc" } }),
    prisma.user.findMany({ where: { role: Role.INSTRUCTOR }, orderBy: { name: "asc" } })
  ]);

  if (!courses.length || !instructors.length) {
    return 0;
  }

  for (let index = 0; index < courses.length; index += 1) {
    await prisma.course.update({
      where: { id: courses[index].id },
      data: { instructorId: instructors[index % instructors.length].id }
    });
  }

  return courses.length;
}

async function main() {
  const passwordReset = await prisma.user.updateMany({
    where: { role: { in: [Role.SENIOR_MANAGER, Role.FINANCE_ADMIN, Role.MANAGER, Role.INSTRUCTOR, Role.STUDENT] } },
    data: { passwordHash: defaultPasswordHash, mustChangePassword: true }
  });
  const instructorMap = await ensureInstructors();
  await ensureCourses(instructorMap);
  const courses = await prisma.course.findMany({ where: { status: "ACTIVE" }, orderBy: { title: "asc" } });
  const managersCreated = await ensureManagers();
  const financeUsers = await ensureFinanceRoles();
  const { npc1, nch2, nch2CourseIds } = await ensureCohorts(courses);
  const students = await ensureTestStudents();
  const enrollment = await assignStudents(students, courses, npc1, nch2, nch2CourseIds);
  const assignments = await balanceInstructorAssignments();

  console.log("iHub LMS seed complete");
  console.log(`Passwords reset count: ${passwordReset.count}`);
  console.log(`Students created/updated: ${students.length}`);
  console.log(`Students enrolled: ${enrollment.enrolled}`);
  console.log("Cohort NCH2 created/updated: yes");
  console.log(`Managers created/updated: ${managersCreated}`);
  console.log(`Finance users created/updated: ${financeUsers}`);
  console.log(`Instructor-course assignments completed: ${assignments}`);
  if (courses.length * 6 > students.length * 3) {
    console.log(`Coverage note: ${courses.length} courses need ${courses.length * 6} seats for 6 each, but 30 students x 3 courses allows ${students.length * 3}. Minimum course coverage reached: ${enrollment.minimumCourseCount}.`);
  }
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
