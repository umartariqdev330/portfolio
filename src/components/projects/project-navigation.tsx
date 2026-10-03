import Link from "next/link";
import { ArrowLeft, ArrowRight, LayoutGrid } from "lucide-react";
import { ProjectCard } from "@/components/projects/project-card";
import { Container } from "@/components/ui/container";
import { getAdjacentProjects, getRelatedProjects } from "@/data/projects";
import type { Project } from "@/types";
import { cn } from "@/lib/utils";

export function ProjectNavigation({ slug }: { slug: string }) {
  const { previous, next } = getAdjacentProjects(slug);
  const related = getRelatedProjects(slug, 2);

  return (
    <Container className="pb-24">
      <section aria-labelledby="related-heading" className="border-t border-line pt-16">
        <h2 id="related-heading" className="text-2xl font-semibold tracking-tight">
          Related Projects
        </h2>
        <ul className="mt-8 grid gap-5 md:grid-cols-2">
          {related.map((project) => (
            <li key={project.slug}>
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>
      </section>

      <nav
        aria-label="Project navigation"
        className="mt-16 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch"
      >
        <Adjacent project={previous} direction="previous" />
        <Link
          href="/projects"
          className="order-last flex min-h-14 items-center justify-center gap-2 rounded-card border border-line px-5 text-sm text-fg-muted transition-colors hover:border-line-strong hover:text-fg sm:order-none"
        >
          <LayoutGrid className="size-4" />
          All projects
        </Link>
        <Adjacent project={next} direction="next" />
      </nav>
    </Container>
  );
}

function Adjacent({ project, direction }: { project?: Project; direction: "previous" | "next" }) {
  if (!project) return <span aria-hidden className="hidden sm:block" />;
  const isNext = direction === "next";
  return (
    <Link
      href={`/projects/${project.slug}`}
      className={cn(
        "group flex min-h-14 flex-col justify-center rounded-card border border-line px-5 py-4 transition-colors hover:border-line-strong hover:bg-surface",
        isNext && "sm:items-end sm:text-right",
      )}
    >
      <span className="label flex items-center gap-2">
        {!isNext && (
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
        )}
        {isNext ? "Next" : "Previous"}
        {isNext && (
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        )}
      </span>
      <span className="mt-1.5 font-medium">{project.title}</span>
    </Link>
  );
}
