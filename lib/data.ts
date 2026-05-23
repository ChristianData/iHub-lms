export const programs = [
  {
    title: "Digital Skills Bootcamp",
    description:
      "Practical computer literacy, productivity tools, online safety, and workplace readiness."
  },
  {
    title: "Web Development",
    description:
      "Frontend foundations, modern JavaScript, responsive interfaces, and project-based learning."
  },
  {
    title: "Entrepreneurship Lab",
    description:
      "Business modeling, customer discovery, finance basics, and venture storytelling."
  }
];

export const courses = [
  {
    code: "WEB-101",
    title: "Frontend Development",
    instructor: "Samuel Kromah",
    students: 34,
    status: "Active"
  },
  {
    code: "DSB-204",
    title: "Digital Skills for Work",
    instructor: "Martha Toe",
    students: 48,
    status: "Active"
  },
  {
    code: "ENT-310",
    title: "Startup Foundations",
    instructor: "Josephine Clarke",
    students: 22,
    status: "Planning"
  }
];

export const students = [
  { name: "Grace Kollie", course: "Frontend Development", attendance: "92%" },
  { name: "Emmanuel Tamba", course: "Digital Skills for Work", attendance: "88%" },
  { name: "Hawa Siafa", course: "Startup Foundations", attendance: "96%" }
];

export const instructors = [
  { name: "Samuel Kromah", focus: "Web Development", courses: 2 },
  { name: "Martha Toe", focus: "Digital Skills", courses: 1 },
  { name: "Josephine Clarke", focus: "Entrepreneurship", courses: 1 }
];

export const assessments = [
  {
    title: "HTML and CSS Project",
    course: "Frontend Development",
    due: "June 7, 2026",
    status: "Open"
  },
  {
    title: "Spreadsheet Skills Check",
    course: "Digital Skills for Work",
    due: "June 12, 2026",
    status: "Draft"
  },
  {
    title: "Pitch Deck Review",
    course: "Startup Foundations",
    due: "June 19, 2026",
    status: "Scheduled"
  }
];

export const broadcasts = [
  {
    title: "Campus orientation",
    audience: "All students",
    status: "Scheduled"
  },
  {
    title: "Instructor planning meeting",
    audience: "Instructors",
    status: "Sent"
  },
  {
    title: "Assessment week reminder",
    audience: "Active cohorts",
    status: "Draft"
  }
];

export const posts = [
  {
    title: "New cohort begins digital skills training",
    date: "May 18, 2026",
    excerpt:
      "Learners from across Monrovia started hands-on training in productivity tools and career readiness."
  },
  {
    title: "Innovation showcase preparation opens",
    date: "May 10, 2026",
    excerpt:
      "Student teams are preparing prototypes, demos, and venture stories for the next showcase."
  },
  {
    title: "Instructor workshop strengthens project feedback",
    date: "April 28, 2026",
    excerpt:
      "Facilitators aligned on assessment rubrics and mentoring practices for upcoming courses."
  }
];

export const attendance = [
  { session: "Week 1: Foundations", present: 30, absent: 4, rate: "88%" },
  { session: "Week 2: Practice Lab", present: 32, absent: 2, rate: "94%" },
  { session: "Week 3: Project Studio", present: 31, absent: 3, rate: "91%" }
];
