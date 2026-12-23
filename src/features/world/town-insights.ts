import { achievements } from "@/data/achievements";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { expertise, personal } from "@/data/personal";
import { research } from "@/data/research";

export type InsightFact = {
  kicker: string;
  title: string;
  body: string;
  href?: string;
  cta?: string;
};

const current = experience.find(({ current }) => current) ?? experience[0];
const teaching = experience.find(({ role }) => /instructor|teach/i.test(role));
const agentic = expertise.find(({ title }) => /agentic/i.test(title));
const leadPaper = research[0];

/**
 * One fact per insight orb, composed only from the portfolio data so the hunt
 * can never claim something the rest of the site does not.
 */
export const insightFacts: InsightFact[] = [
  {
    kicker: "Meet " + personal.firstName,
    title: personal.headline,
    body: personal.intro,
    href: "/portfolio",
    cta: "Open Quick Portfolio",
  },
  {
    kicker: "Right now",
    title: `${current.role} at ${current.company}`,
    body: current.highlights[0] ?? "",
    href: "/portfolio#experience",
    cta: "See experience",
  },
  {
    kicker: "Retrieval craft",
    title: "Production RAG pipelines",
    body: current.highlights[1] ?? personal.intro,
  },
  {
    kicker: leadPaper?.status ?? "Research",
    title: leadPaper?.area ?? "Research",
    body: leadPaper?.description ?? "",
    href: "/portfolio#research",
    cta: "Read the research",
  },
  {
    kicker: "Publications",
    title: `${research.length} research papers`,
    body: research.map(({ area, status }) => `${area} — ${status}`).join(" · "),
    href: "/portfolio#research",
    cta: "Browse papers",
  },
  {
    kicker: "Teaching",
    title: teaching ? `${teaching.role.split("—")[0].trim()}, ${teaching.company}` : "Teaching",
    body: teaching?.highlights[0] ?? "",
  },
  {
    kicker: "Recognition",
    title: `${achievements.length} awards and honours`,
    body: achievements.map(({ title, context }) => `${title} — ${context}`).join(" · "),
    href: "/portfolio#achievements",
    cta: "See achievements",
  },
  {
    kicker: "Education",
    title: education[0] ? `${education[0].degree}` : "Education",
    body: education.map(({ degree, institution, period }) => `${degree}, ${institution} (${period})`).join(" · "),
  },
  {
    kicker: "Toolkit",
    title: agentic?.title ?? "Agentic AI",
    body: agentic ? agentic.items.join(" · ") : personal.focus.join(" · "),
    href: "/portfolio#skills",
    cta: "See all skills",
  },
  {
    kicker: "Model platforms",
    title: "Picks the right model per job",
    body: current.highlights[3] ?? current.tags.join(" · "),
    href: "/resume",
    cta: "View résumé",
  },
];
