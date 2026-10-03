import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ProjectCard } from "@/components/projects/project-card";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { projects } from "@/data/projects";
import { cn } from "@/lib/utils";

/** Rhythm: large, two small, large — repeated for however many featured projects exist. */
const pattern = ["feature", "compact", "compact"] as const;

export function Projects() {
  const featured = projects.filter((project) => project.featured);

  return (
    <Section id="work">
      <Container>
        <SectionHeading
          index="04"
          eyebrow="Projects"
          title="Selected Work"
          description="A selection of AI systems, research projects, and intelligent applications I've built."
        />

        <ul className="grid gap-5 md:grid-cols-2">
          {featured.map((project, i) => {
            const variant = pattern[i % pattern.length];
            return (
              <Reveal
                as="li"
                key={project.slug}
                delay={variant === "compact" && i % 3 === 2 ? 0.08 : 0}
                className={cn(variant === "feature" && "md:col-span-2")}
              >
                <ProjectCard project={project} variant={variant} />
              </Reveal>
            );
          })}
        </ul>

        <Reveal className="mt-12 flex justify-center">
          <ButtonLink href="/projects" variant="secondary">
            View All Projects
            <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </ButtonLink>
        </Reveal>
      </Container>
    </Section>
  );
}
