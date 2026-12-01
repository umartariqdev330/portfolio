import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ProjectCard } from "@/components/projects/project-card";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { projects } from "@/data/projects";
import { cn } from "@/lib/utils";

const pattern = ["feature", "card", "card"] as const;

export function Projects() {
  const featured = projects.filter((project) => project.featured);

  return (
    <Section id="work">
      <Container>
        <SectionHeading
          index="01"
          eyebrow="Selected Work"
          title="AI Systems & Case Studies"
          description="Production AI products, agentic workflows, and applied research — each with architecture diagrams and engineering decisions."
          action={
            <Link
              href="/projects"
              className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-fg shadow-xs transition-colors hover:border-line-strong hover:bg-surface-2"
            >
              All {projects.length} projects
              <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          }
        />

        <ul className="grid gap-5 md:grid-cols-2">
          {featured.map((project, i) => {
            const variant = pattern[i % pattern.length];
            return (
              <Reveal
                as="li"
                key={project.slug}
                delay={0.04 * (i % 2)}
                className={cn(variant === "feature" && "md:col-span-2")}
              >
                <ProjectCard project={project} variant={variant} />
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
