import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProjectVisual } from "@/components/projects/project-visual";
import { Badge } from "@/components/ui/badge";
import type { Project } from "@/types";
import { cn } from "@/lib/utils";

/**
 * Modern Minimal Bento project card.
 * - "feature": spans 2 columns with side-by-side content and visual preview.
 * - "card": compact vertical Bento card used in 2-column grids.
 */
export function ProjectCard({
  project,
  variant = "card",
  headingLevel: Heading = "h3",
}: {
  project: Project;
  variant?: "feature" | "card";
  headingLevel?: "h2" | "h3";
}) {
  const isFeature = variant === "feature";

  return (
    <article
      className={cn(
        "bento-card-interactive group relative flex h-full flex-col gap-5 p-4 sm:p-5",
        isFeature && "md:grid md:grid-cols-[1.05fr_1fr] md:items-center md:gap-8 md:p-6",
      )}
    >
      <ProjectVisual
        type={project.visual}
        className={cn("aspect-[5/3]", isFeature && "md:order-2")}
      />

      <div className={cn("flex flex-1 flex-col px-1 pb-1", isFeature && "md:py-2 md:pl-2")}>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[0.7rem] font-medium text-accent">
            {project.number}
          </span>
          <span className="label">{project.category}</span>
        </div>

        <Heading
          className={cn(
            "mt-3.5 font-semibold tracking-tight text-balance text-fg transition-colors duration-150 group-hover:text-accent",
            isFeature ? "text-2xl sm:text-3xl" : "text-xl",
          )}
        >
          <Link
            href={`/projects/${project.slug}`}
            className="rounded-sm after:absolute after:inset-0 after:rounded-card after:content-['']"
          >
            {project.title}
          </Link>
        </Heading>

        <p className="mt-2.5 text-sm leading-relaxed text-pretty text-fg-muted sm:text-[0.95rem]">
          {project.summary}
        </p>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tags">
          {project.tags.map((tag) => (
            <li key={tag}>
              <Badge>{tag}</Badge>
            </li>
          ))}
        </ul>

        <p
          className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-fg"
          aria-hidden
        >
          View Case Study
          <ArrowUpRight className="size-4 text-accent transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </p>
      </div>
    </article>
  );
}
