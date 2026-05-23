import Link from "next/link";
import { Brand } from "@/components/Brand";
import { prisma } from "@/lib/prisma";
import { publicNavigation } from "@/lib/navigation";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [courses, posts] = await Promise.all([
    prisma.course.findMany({ where: { status: { in: ["ACTIVE", "PLANNING"] } }, take: 4 }),
    prisma.post.findMany({ where: { published: true }, orderBy: { createdAt: "desc" }, take: 3 })
  ]);

  return (
    <>
      <div className="public-shell">
        <nav className="public-nav">
          <Brand />
          <div className="public-nav-links">
            {publicNavigation.map((item) => (
              <Link className={item.href === "/login" ? "button secondary" : ""} href={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">Helping Create Bigger Futures</span>
            <h1>Skills + Solutions</h1>
            <p>
              Innovations Hub Liberia prepares learners, teams, entrepreneurs,
              and partners for today&apos;s workplace through hands-on,
              instructor-led technology training and practical ICT solutions.
            </p>
            <div className="hero-actions">
              <Link className="button" href="/login">Access LMS</Link>
              <Link className="button secondary" href="#courses">View Courses</Link>
            </div>
          </div>
        </section>
      </div>

      <section className="public-section" id="work">
        <div className="section-header">
          <span className="eyebrow">What We Do</span>
          <h2>Technology training and services available to everyone.</h2>
          <p>
            iHub Liberia is a training and social entrepreneurship ICT
            consultancy venture bridging the digital gap in Liberia and across
            Africa through in-demand skills, tailored services, and community
            technology programs.
          </p>
        </div>
        <div className="grid">
          <article className="card">
            <h3>Corporate Training</h3>
            <p>Hands-on, instructor-led public and private training for teams, budgets, and skill requirements.</p>
          </article>
          <article className="card">
            <h3>Career Training</h3>
            <p>Technology and productivity programs that help learners prepare for high-growth digital careers.</p>
          </article>
          <article className="card">
            <h3>Consultancy</h3>
            <p>Technology solutions for business challenges, including websites, databases, networking, and support.</p>
          </article>
          <article className="card">
            <h3>Tech Events</h3>
            <p>Boot camps, hackathons, conferences, and meetups that connect students with industry experts.</p>
          </article>
        </div>
      </section>

      <section className="public-band">
        <div>
          <span className="eyebrow">Our Mission</span>
          <h2>Result-oriented training and services for institutions and individuals.</h2>
        </div>
        <p>
          The LMS supports iHub Liberia&apos;s participant-oriented training model:
          tracking courses, cohorts, assessments, attendance, and communication
          so facilitators can focus on impact during and after each program.
        </p>
      </section>

      <section className="public-section" id="courses">
        <div className="section-header">
          <span className="eyebrow">Training Services</span>
          <h2>Courses offered</h2>
          <p>Programs mirror Innovations Hub Liberia&apos;s practical training areas.</p>
        </div>
        <div className="grid course-grid">
          {courses.map((course) => (
            <article className="card" key={course.id}>
              <span className="course-code">{course.code}</span>
              <h3>{course.title}</h3>
              <p>{course.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-section" id="news">
        <div className="section-header">
          <span className="eyebrow">Latest Posts</span>
          <h2>Recent news</h2>
          <p>Updates from Innovations Hub Liberia programs, events, and learning opportunities.</p>
        </div>
        <div className="grid">
          {posts.map((post) => (
            <article className="card" key={post.id}>
              <span className="eyebrow">
                {new Intl.DateTimeFormat("en", {
                  month: "long",
                  day: "numeric",
                  year: "numeric"
                }).format(post.createdAt)}
              </span>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="public-footer">
        <div>
          <h2>Innovations Hub Liberia</h2>
          <p>10th Street & Coleman Avenue Intersection, Sinkor, Liberia</p>
          <p>Phone: (+231) 778669370 · Email: info@ihubliberia.com</p>
        </div>
        <Link className="button secondary" href="/login">Staff LMS Login</Link>
      </section>
    </>
  );
}
