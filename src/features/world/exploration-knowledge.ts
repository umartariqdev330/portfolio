import { hackathons, workshops } from "@/data/achievements";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { projects } from "@/data/projects";
import { research } from "@/data/research";
import { skills } from "@/data/skills";
import type { Repo } from "@/lib/github";
import type { LocationId } from "./locations";

export type KnowledgeRecord = {
  id: string;
  location: LocationId;
  title: string;
  detail: string;
  topics: string[];
  exhibit?: string;
  href?: string;
};

const normalize = (topic: string) => topic.trim().toLowerCase();
const topicAliases: Record<string, string> = {
  "agentic rag": "RAG",
  "django rest": "Django REST Framework",
};

export function buildKnowledge(repositories: readonly Repo[], productionExhibits: readonly KnowledgeRecord[]) {
  const definitions = new Map(skills.map(({ name }) => [normalize(name), name]));
  const createTopics = (values: readonly string[]) => Array.from(new Set(
    values.map((value) => topicAliases[normalize(value)] ?? definitions.get(normalize(value)) ?? value),
  ));

  const records: KnowledgeRecord[] = [
    ...productionExhibits,
    ...projects.map((item): KnowledgeRecord => ({
      id: `project-${item.slug}`, location: "projects", title: item.title, detail: item.summary,
      topics: createTopics([...item.technologies, ...item.domains, ...item.tags]),
      href: `/projects/${item.slug}`,
    })),
    ...hackathons.map((item, index): KnowledgeRecord => ({
      id: `hackathon-${index}`, location: "projects", title: item.name,
      detail: item.summary, topics: createTopics(item.tags), href: "/portfolio#achievements",
    })),
    ...research.map((item, index): KnowledgeRecord => ({
      id: `research-${index}`, location: "research", title: item.title, detail: item.description,
      topics: createTopics(item.topics), exhibit: `research-${index + 1}`, href: item.href,
    })),
    ...experience.map((item, index): KnowledgeRecord => ({
      id: `career-${index}`, location: "experience", title: `${item.role} · ${item.company}`,
      detail: item.highlights[0], topics: createTopics([...item.tags, item.company]),
      exhibit: `experience-${index + 1}`,
    })),
    ...education.map((item, index): KnowledgeRecord => ({
      id: `degree-${index}`, location: "learning", title: item.degree,
      detail: [item.institution, item.period, item.status].filter(Boolean).join(" · "),
      topics: [item.institution.split(",")[0]], exhibit: `degree-${index + 1}`,
    })),
    ...workshops.map((item, index): KnowledgeRecord => ({
      id: `workshop-${index}`, location: "learning", title: item.title, detail: item.highlights[0],
      topics: [item.organisation.split(",")[0], "Python", "Machine Learning"],
      href: "/portfolio#achievements",
    })),
  ];

  for (const repository of repositories) {
    const language = repository.language && definitions.get(normalize(repository.language));
    if (!language) continue;
    records.push({
      id: `repo-${repository.name}`, location: "projects", title: repository.name,
      detail: repository.description ?? `Public ${language} repository on GitHub.`,
      topics: [language], href: repository.url,
    });
  }

  return records;
}
