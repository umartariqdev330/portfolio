import {
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Mail,
  MapPin,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ProjectVisual } from "@/components/projects/project-visual";
import { ContactForm } from "@/components/sections/contact-form";
import { CopyEmail } from "@/components/ui/copy-email";
import { socials } from "@/components/ui/social-links";
import { achievements, hackathons, workshops } from "@/data/achievements";
import { certifications } from "@/data/certifications";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { about, expertise, exploring, personal } from "@/data/personal";
import { projects } from "@/data/projects";
import { research } from "@/data/research";
import { skillCategories, skills } from "@/data/skills";
import { contactConfigured } from "@/lib/contact-delivery";
import { getPublicRepos } from "@/lib/github";
import { hasResume } from "@/lib/resume";
import type { LocationId } from "./locations";
import styles from "./location-content.module.css";

const contentByLocation = {
  about: AboutContent,
  projects: ProjectsContent,
  research: ResearchContent,
  experience: ExperienceContent,
  learning: LearningContent,
  skills: SkillsContent,
  contact: ContactContent,
} satisfies Record<LocationId, () => React.ReactNode>;

export function LocationContent({ id, contactPurposes = false }: { id: LocationId; contactPurposes?: boolean }) {
  const Content = contentByLocation[id];
  return (
    <div className={styles.content}>
      {id === "contact" ? <ContactContent showPurposes={contactPurposes} /> : <Content />}
    </div>
  );
}

function Tags({ items, label }: { items: readonly string[]; label: string }) {
  return (
    <ul className={styles.tags} aria-label={label}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function ResumeLink() {
  return hasResume() ? (
    <a className={styles.action} href={personal.resumePath} download>
      <ArrowDownToLine aria-hidden /> Download résumé
    </a>
  ) : (
    <Link className={styles.action} href="/resume">
      View résumé <ArrowUpRight aria-hidden />
    </Link>
  );
}

function AboutContent() {
  return (
    <>
      <div className={styles.identity}>
        <Image
          src={personal.portrait}
          alt={`Portrait of ${personal.name}`}
          width={88}
          height={104}
        />
        <div>
          <h3>{personal.name}</h3>
          <p>
            {personal.currentRole.title} at {personal.currentRole.company}
          </p>
          <p className={styles.metadata}>
            <MapPin aria-hidden /> {personal.location}
          </p>
        </div>
      </div>
      <p className={styles.lead}>{personal.intro}</p>
      <Tags items={personal.focus} label="Areas of specialization" />
      <div className={styles.actions}>
        <ResumeLink />
        <a className={styles.action} href="#contact">
          <Mail aria-hidden /> Get in touch
        </a>
      </div>
      <div className={styles.prose}>
        {about.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </>
  );
}

function ProjectsContent() {
  const productionWork = experience.find(({ company }) => company === personal.currentRole.company);

  return (
    <>
      {projects.length > 0 && (
        <section className={styles.category}>
          <h3>Case studies</h3>
          <ul className={styles.rows}>
            {projects.map((project) => (
              <li className={styles.entry} key={project.slug}>
                <ProjectVisual type={project.visual} className={styles.projectVisual} />
                <p className={styles.metadata}>{project.category}</p>
                <h4>
                  <Link className={styles.textLink} href={`/projects/${project.slug}`}>
                    {project.title}
                  </Link>
                </h4>
                <p>{project.summary}</p>
                <Tags items={project.tags} label="Technologies" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className={styles.category}>
        <h3>Public repositories</h3>
        <p>
          Browse the latest public repositories, including AI applications and software engineering
          projects.
        </p>
        <div className={styles.actions}>
          <Link className={styles.action} href="/projects">
            All repositories <ArrowUpRight aria-hidden />
          </Link>
          <a
            className={styles.action}
            href={personal.github}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <ArrowUpRight aria-hidden />
          </a>
        </div>
        <Suspense
          fallback={
            <p role="status" className={styles.metadata}>
              Loading repositories…
            </p>
          }
        >
          <RepositoryList />
        </Suspense>
      </section>
      {productionWork && (
        <section className={styles.category}>
          <h3>Production work</h3>
          <p className={styles.metadata}>{productionWork.company}</p>
          <ul className={styles.bullets}>
            {productionWork.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

async function RepositoryList() {
  const repositories = await getPublicRepos();

  if (!repositories?.length) return null;

  return (
    <ul className={styles.rows} aria-label="Recently updated repositories">
      {repositories.slice(0, 5).map((repo) => (
        <li key={repo.name} className={styles.entry}>
          <h4>
            <a
              className={styles.textLink}
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {repo.name} <ArrowUpRight aria-hidden />
            </a>
          </h4>
          {repo.description && <p>{repo.description}</p>}
          <p className={styles.metadata}>
            {repo.language && <span>{repo.language}</span>}
            {repo.stars > 0 && (
              <span>
                <Star aria-hidden /> {repo.stars} {repo.stars === 1 ? "star" : "stars"}
              </span>
            )}
            <span>
              Updated{" "}
              {new Date(repo.updated).toLocaleDateString("en-GB", {
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}

function ResearchContent() {
  return (
    <ul className={styles.rows} aria-label="Research papers">
      {research.map((item) => (
        <li className={styles.entry} key={item.title}>
          <p className={styles.metadata}>{item.area}</p>
          <h3>{item.title}</h3>
          {item.status && <p className={styles.status}>{item.status}</p>}
          <p>{item.description}</p>
          <Tags items={item.topics} label="Research topics" />
          {item.href && (
            <a
              className={styles.textLink}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read paper: ${item.title}`}
            >
              Read paper <ArrowUpRight aria-hidden />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function ExperienceContent() {
  return (
    <ol className={styles.timeline}>
      {experience.map((item) => (
        <li className={styles.entry} key={`${item.company}-${item.role}`}>
          <p className={styles.metadata}>
            {item.start} – {item.end}
          </p>
          <h3>{item.role}</h3>
          <p className={styles.lead}>
            {item.company} · {item.location}
          </p>
          <ul className={styles.bullets}>
            {item.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
          <Tags items={item.tags} label="Technologies and disciplines" />
        </li>
      ))}
    </ol>
  );
}

function LearningContent() {
  return (
    <>
      <section className={styles.category}>
        <h3>Education</h3>
        <ul className={styles.rows}>
          {education.map((item) => (
            <li className={styles.entry} key={item.degree}>
              <p className={styles.metadata}>{item.period}</p>
              <h4>{item.degree}</h4>
              <p>{item.institution}</p>
              <p className={styles.status}>
                {[item.status, item.detail].filter(Boolean).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.category}>
        <h3>Certifications</h3>
        <ul className={styles.rows}>
          {certifications.map((item) => (
            <li className={styles.entry} key={item.title}>
              {item.href ? (
                <a
                  href={item.href}
                  className={styles.textLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.title} <ArrowUpRight aria-hidden />
                </a>
              ) : (
                <p className={styles.certification}>{item.title}</p>
              )}
              {(item.issuer || item.date) && (
                <p className={styles.metadata}>
                  {[item.issuer, item.date].filter(Boolean).join(" · ")}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.category}>
        <h3>Honors &amp; awards</h3>
        <ul className={styles.rows}>
          {achievements.map((item) => (
            <li className={styles.entry} key={item.title}>
              <h4>{item.title}</h4>
              <p>{item.context}</p>
              {item.photo && (
                <details className={styles.evidence}>
                  <summary aria-label={`View award photo: ${item.title}`}>
                    View award photo <ChevronDown aria-hidden />
                  </summary>
                  <Image
                    src={item.photo.src}
                    alt={item.photo.alt}
                    width={item.photo.width}
                    height={item.photo.height}
                    sizes="(max-width: 420px) 100vw, 360px"
                  />
                </details>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.category}>
        <h3>Hackathons &amp; workshops</h3>
        <ul className={styles.rows}>
          {hackathons.map((item) => (
            <li className={styles.entry} key={item.name}>
              <p className={styles.metadata}>{item.date}</p>
              <h4>{item.name}</h4>
              {item.result && <p className={styles.status}>{item.result}</p>}
              <p>{item.summary}</p>
              <Tags items={item.tags} label="Technologies" />
            </li>
          ))}
          {workshops.map((item) => (
            <li className={styles.entry} key={item.title}>
              <p className={styles.metadata}>{item.date}</p>
              <h4>{item.title}</h4>
              <p>
                {item.role} · {item.organisation}
              </p>
              <ul className={styles.bullets}>
                {item.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function SkillsContent() {
  return (
    <>
      <section className={styles.category}>
        <h3>Technical stack</h3>
        <ul className={styles.rows}>
          {skillCategories.map((category) => (
            <li className={styles.entry} key={category}>
              <h4>{category}</h4>
              <Tags
                items={skills
                  .filter((skill) => skill.category === category)
                  .map((skill) => skill.name)}
                label={`${category} skills`}
              />
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.category}>
        <h3>Specializations</h3>
        <ul className={styles.rows}>
          {expertise.map((area) => (
            <li className={styles.entry} key={area.title}>
              <h4>{area.title}</h4>
              <Tags items={area.items} label={area.title} />
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.category}>
        <h3>Currently exploring</h3>
        <Tags items={exploring} label="Areas of exploration" />
      </section>
    </>
  );
}

function ContactContent({ showPurposes = false }: { showPurposes?: boolean } = {}) {
  const bookingLink = process.env.NEXT_PUBLIC_CAL_LINK;

  return (
    <>
      <p className={styles.lead}>
        Open to AI engineering roles, applied research collaborations, and building production AI
        products.
      </p>
      <div className={styles.email}>
        <a className={styles.textLink} href={`mailto:${personal.email}`}>
          <Mail aria-hidden /> {personal.email}
        </a>
        <CopyEmail email={personal.email} />
      </div>
      <div className={styles.actions}>
        {socials
          .filter(({ href }) => href.startsWith("https://"))
          .map(({ label, href, Icon }) => (
            <a
              className={styles.action}
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon aria-hidden /> {label}
            </a>
          ))}
        <ResumeLink />
        {bookingLink && (
          <a className={styles.action} href={bookingLink} target="_blank" rel="noopener noreferrer">
            <CalendarDays aria-hidden /> Book a 15-minute call
          </a>
        )}
      </div>
      <section className={styles.category}>
        <h3>Send a message</h3>
        <div className={styles.form}>
          <ContactForm enabled={contactConfigured()} showPurposes={showPurposes} />
        </div>
      </section>
    </>
  );
}
