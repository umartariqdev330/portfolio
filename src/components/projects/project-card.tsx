import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProjectVisual } from "@/components/projects/project-visual";
import { Badge } from "@/components/ui/badge";
import { Tilt } from "@/components/ui/tilt";
import type { Project } from "@/types";
import { cn } from "@/lib/utils";

/**
 * "feature" spans the full width with text and visual side by side;
 * "compact" stacks the visual above the text.
 * The title link is stretched over the whole card, so the card is one click target.
 */
export function ProjectCard({
  project,
  variant = "compact",
  headingLevel: Heading = "h3",
}: {
  project: Project;
  variant?: "feature" | "compact";
  headingLevel?: "h2" | "h3";
}) {
  const feature = variant === "feature";

  return (
    <Tilt>
      <article
        className={cn(
          "group card relative flex h-full flex-col gap-6 p-4 transition-[border-color,box-shadow] duration-500 ease-out-expo hover:border-line-strong sm:p-5",
          feature && "md:grid md:grid-cols-[1fr_1.1fr] md:items-center md:gap-8",
        )}
      >
        <ProjectVisual
          type={project.visual}
          className={cn("aspect-[5/3]", feature && "md:order-2")}
        />

        <div className={cn("flex flex-1 flex-col px-1 pb-1", feature && "md:py-4 md:pl-3")}>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-accent">{project.number}</span>
            <span aria-hidden className="h-px w-6 bg-line-strong" />
            <span className="label">{project.category}</span>
          </div>

          <Heading
            className={cn(
              "mt-4 font-semibold tracking-tight text-balance",
              feature ? "text-2xl sm:text-3xl" : "text-xl",
            )}
          >
            <Link
              href={`/projects/${project.slug}`}
              className="rounded-sm after:absolute after:inset-0 after:rounded-card after:content-['']"
            >
              {project.title}
            </Link>
          </Heading>

          <p className="mt-3 leading-relaxed text-pretty text-fg-muted">{project.summary}</p>

          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tags">
            {project.tags.map((tag) => (
              <li key={tag}>
                <Badge>{tag}</Badge>
              </li>
            ))}
          </ul>

          <p
            className="mt-auto flex items-center gap-1.5 pt-6 text-sm font-medium text-fg"
            aria-hidden
          >
            View Case Study
            <ArrowUpRight className="size-4 text-accent transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </p>
        </div>
      </article>
    </Tilt>
  );
}
