import Link from "next/link";
import { ArrowLeft, Award, Info } from "lucide-react";
import { ProjectVisual } from "@/components/projects/project-visual";
import { SceneSlot } from "@/components/three/scene-slot";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import type { Project } from "@/types";

export function ProjectHero({ project }: { project: Project }) {
  return (
    <header className="relative overflow-hidden pt-28 pb-14 sm:pt-36">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0" />
      <Container className="relative">
        <Link
          href="/projects"
          className="group inline-flex items-center gap-2 rounded-md text-sm text-fg-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
          Back to projects
        </Link>

        <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="label flex items-center gap-3">
              <span className="text-accent">{project.number}</span>
              <span aria-hidden className="h-px w-8 bg-line-strong" />
              {project.category}
            </p>
            <h1 className="mt-5 text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
              {project.title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-fg-muted">
              {project.summary}
            </p>
            <ul className="mt-7 flex flex-wrap gap-2" aria-label="Tags">
              {project.tags.map((tag) => (
                <li key={tag}>
                  <Badge tone="accent">{tag}</Badge>
                </li>
              ))}
            </ul>
            {project.award && (
              <p className="mt-7 flex max-w-2xl items-center gap-3 rounded-control border border-accent/30 bg-accent-soft px-4 py-3 text-sm font-medium">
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
          {/* 3D pipeline built from the architecture data; the SVG shows until it's ready (and if WebGL is unavailable). */}
          <div className="relative aspect-[5/3] overflow-hidden rounded-xl border border-line bg-bg/60 shadow-card">
            <div aria-hidden className="bg-grid absolute inset-0 opacity-60" />
            <SceneSlot
              scene="project"
              project={{
                visual: project.visual,
                stages: project.architecture.stages.map((stage) =>
                  stage.map(({ id, label }) => ({ id, label })),
                ),
              }}
              keepFallbackUntilReady
              fallback={
                <ProjectVisual type={project.visual} className="h-full rounded-none border-0" />
              }
              className="absolute inset-0"
            />
          </div>
        </div>
      </Container>
    </header>
  );
}
