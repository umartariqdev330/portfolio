import Link from "next/link";
import { ArrowLeft, Award, Info } from "lucide-react";
import { ProjectVisual } from "@/components/projects/project-visual";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import type { Project } from "@/types";

export function ProjectHero({ project }: { project: Project }) {
  return (
    <header className="pt-28 pb-14 sm:pt-36">
      <Container>
        <Link
          href="/projects"
          className="group inline-flex items-center gap-2 text-sm text-fg-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
          Back to projects
        </Link>

        <div className="bento-card mt-6 grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2/80 px-3 py-1 font-mono text-[0.7rem] font-medium tracking-wider text-fg-muted uppercase">
              <span className="text-accent">{project.number}</span>
              {project.category}
            </p>
            <h1 className="display-heading mt-4 text-3xl leading-[1.08] text-balance text-fg sm:text-5xl">
              {project.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-pretty text-fg-muted sm:text-lg">
              {project.summary}
            </p>
            <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Tags">
              {project.tags.map((tag) => (
                <li key={tag}>
                  <Badge tone="accent">{tag}</Badge>
                </li>
              ))}
            </ul>
            {project.award && (
              <p className="mt-6 flex max-w-2xl items-center gap-3 rounded-control border border-accent/25 bg-accent-soft px-4 py-3 text-sm font-medium text-fg">
                <Award className="size-4 shrink-0 text-accent" aria-hidden />
                {project.award}
              </p>
            )}
            {project.note && (
              <p className="mt-3 flex max-w-2xl gap-3 rounded-control border border-line bg-surface px-4 py-3 text-sm text-fg-muted">
                <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                {project.note}
              </p>
            )}
          </div>

          <ProjectVisual type={project.visual} className="aspect-[5/3]" />
        </div>
      </Container>
    </header>
  );
}
