import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectJsonLd } from "@/components/json-ld";
import { ProjectHero } from "@/components/projects/project-hero";
import { ProjectNavigation } from "@/components/projects/project-navigation";
import { ProjectOverview } from "@/components/projects/project-overview";
import { getProject, projects } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const url = `/projects/${project.slug}`;
  return {
    title: project.title,
    description: project.summary,
    keywords: project.tags,
    alternates: { canonical: url },
    openGraph: { type: "article", url, title: project.title, description: project.summary },
    twitter: { card: "summary_large_image", title: project.title, description: project.summary },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <article>
      <ProjectHero project={project} />
      <ProjectOverview project={project} />
      <ProjectNavigation slug={project.slug} />
      <ProjectJsonLd project={project} />
    </article>
  );
}
