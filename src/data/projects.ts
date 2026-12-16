import type { Project, ProjectDomain } from "@/types";

export const projectDomains: ProjectDomain[] = [
  "Generative AI",
  "Agentic AI",
  "RAG",
  "NLP",
  "Machine Learning",
  "Automation",
];

/** Case-study projects (empty — work is listed from GitHub). */
export const projects: Project[] = [];

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export function getAdjacentProjects(slug: string) {
  const index = projects.findIndex((project) => project.slug === slug);
  return {
    previous: index > 0 ? projects[index - 1] : undefined,
    next: index < projects.length - 1 ? projects[index + 1] : undefined,
  };
}

export function getRelatedProjects(slug: string, limit = 3) {
  const current = getProject(slug);
  if (!current) return [];
  return projects
    .filter((project) => project.slug !== slug)
    .map((project) => ({
      project,
      shared: project.domains.filter((d) => current.domains.includes(d)).length,
    }))
    .sort((a, b) => b.shared - a.shared)
    .slice(0, limit)
    .map(({ project }) => project);
}