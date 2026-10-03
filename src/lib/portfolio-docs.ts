import { achievements, hackathons, workshops } from "@/data/achievements";
import { certifications } from "@/data/certifications";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { about, expertise, exploring, personal } from "@/data/personal";
import { publishedPosts } from "@/data/posts";
import { projects } from "@/data/projects";
import { research } from "@/data/research";
import { skillCategories, skills } from "@/data/skills";

/*
 * The portfolio as small, self-contained documents — built from src/data, never duplicated.
 * Used by the chatbot (all documents as context) and the RAG demo (retrieves the best few).
 * Server-side only.
 */
export type PortfolioDoc = { id: string; title: string; text: string };

export function portfolioDocs(): PortfolioDoc[] {
  const docs: PortfolioDoc[] = [
    {
      id: "profile",
      title: `${personal.name} — profile`,
      text: [
        `${personal.name} is an ${personal.role} based in ${personal.location}.`,
        personal.intro,
        ...about,
        `Current role: ${personal.currentRole.title} at ${personal.currentRole.company}. Focus: ${personal.focus.join(", ")}.`,
      ].join(" "),
    },
    {
      id: "contact",
      title: "Contact and links",
      text: `Email: ${personal.email}. LinkedIn: ${personal.linkedin}. GitHub: ${personal.github}. Resume PDF: ${personal.resumePath}. The contact form is at the bottom of the home page.`,
    },
    {
      id: "expertise",
      title: "What he builds",
      text: expertise.map((area) => `${area.title}: ${area.items.join(", ")}.`).join(" "),
    },
    ...experience.map((job, i) => ({
      id: `experience-${i}`,
      title: `${job.role} — ${job.company}`,
      text: `${job.role} at ${job.company} (${job.location}), ${job.start} – ${job.end}${job.current ? ", current role" : ""}. ${job.highlights.join(" ")}${job.tags.length ? ` Technologies: ${job.tags.join(", ")}.` : ""}`,
    })),
    ...projects.map((project) => ({
      id: `project-${project.slug}`,
      title: `Project: ${project.title}`,
      text: [
        `${project.title} (${project.category}), case study at /projects/${project.slug}.`,
        project.summary,
        project.award && `Award: ${project.award}.`,
        project.note && `Scope: ${project.note}`,
        `Problem: ${project.problem}`,
        `Solution: ${project.solution}`,
        `Features: ${project.features.join("; ")}.`,
        `His contribution: ${project.contribution.join(" ")}`,
        `Technologies: ${project.technologies.join(", ")}.`,
        ...(project.results ?? []).map((result) => `Result: ${result.value} ${result.label}.`),
      ]
        .filter(Boolean)
        .join(" "),
    })),
    ...research.map((paper, i) => ({
      id: `research-${i}`,
      title: `Research: ${paper.title}`,
      text: `${paper.title}${paper.status ? ` (${paper.status})` : ""}. ${paper.area}. ${paper.description}`,
    })),
    {
      id: "education",
      title: "Education",
      text: education
        .map(
          (degree) =>
            `${degree.degree}, ${degree.institution}, ${degree.period}${degree.detail ? `, ${degree.detail}` : ""}${degree.status ? ` (${degree.status})` : ""}.`,
        )
        .join(" "),
    },
    {
      id: "awards",
      title: "Awards and hackathons",
      text: [
        ...achievements.map((item) => `${item.title} — ${item.context}.`),
        ...hackathons.map(
          (item) =>
            `${item.name} (${item.date})${item.result ? `, ${item.result}` : ""}: ${item.summary}`,
        ),
      ].join(" "),
    },
    {
      id: "certifications",
      title: "Certifications and workshops",
      text: [
        ...certifications.map((cert) => `${cert.title}${cert.issuer ? ` (${cert.issuer})` : ""}.`),
        ...workshops.map(
          (item) =>
            `${item.role}: "${item.title}", ${item.organisation}, ${item.date}. ${item.highlights.join(" ")}`,
        ),
      ].join(" "),
    },
    ...(publishedPosts.length > 0
      ? [
          {
            id: "writing",
            title: "Writing",
            text: publishedPosts
              .map((post) => `"${post.title}" (${post.date}, /blog/${post.slug}): ${post.summary}`)
              .join(" "),
          },
        ]
      : []),
    {
      id: "skills",
      title: "Skills",
      text:
        skillCategories
          .map(
            (category) =>
              `${category}: ${skills
                .filter((skill) => skill.category === category)
                .map((skill) => skill.name)
                .join(", ")}.`,
          )
          .join(" ") + ` Currently exploring: ${exploring.join(", ")}.`,
    },
  ];
  return docs;
}
