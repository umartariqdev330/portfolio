import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import type { Project } from "@/types";

/**
 * The body of a case study. Optional sections (results, screenshots, links) only render
 * with real data, and section numbers are assigned in order so there are never gaps.
 */
export function ProjectOverview({ project }: { project: Project }) {
  let count = 0;
  const next = () => String(++count).padStart(2, "0");

  return (
    <Container className="space-y-20 pb-20 sm:space-y-24">
      {project.meta && project.meta.length > 0 && (
        <dl className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {project.meta.map((item) => (
            <div key={item.label} className="bg-surface p-5">
              <dt className="label">{item.label}</dt>
              <dd className="mt-2 font-medium">{item.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Block index={next()} title="Problem">
          <p>{project.problem}</p>
        </Block>
        <Block index={next()} title="Solution">
          <p>{project.solution}</p>
        </Block>
      </div>

      <Part
        index={next()}
        title="Architecture"
        description="Select any component to see its role in the pipeline."
      >
        <div className="card p-4 sm:p-8">
          <ArchitectureDiagram
            diagram={project.architecture}
            direction="auto"
            label={`${project.title} architecture`}
          />
        </div>
      </Part>

      <Part index={next()} title="Technical Approach">
        <ol className="grid gap-5 sm:grid-cols-2">
          {project.implementation.map((step, i) => (
            <Reveal as="li" key={step.title} delay={0.05 * (i % 2)} className="card p-6">
              <p className="font-mono text-xs text-accent">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-3 text-lg font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-fg-muted">{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </Part>

      <Part index={next()} title="Features">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {project.features.map((feature, i) => (
            <Reveal
              as="li"
              key={feature}
              delay={0.03 * (i % 3)}
              className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3.5"
            >
              <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span className="text-sm leading-relaxed">{feature}</span>
            </Reveal>
          ))}
        </ul>
      </Part>

      <div className="grid gap-5 lg:grid-cols-2">
        <Block index={next()} title="Technology Stack">
          <ul className="flex flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <li key={tech}>
                <Badge>{tech}</Badge>
              </li>
            ))}
          </ul>
        </Block>
        <Block index={next()} title="My Contribution">
          <BulletList items={project.contribution} />
        </Block>
      </div>

      <Part index={next()} title="Engineering Challenges">
        <div className="card p-6 sm:p-8">
          <div className="text-fg-muted">
            <BulletList items={project.considerations} />
          </div>
        </div>
      </Part>

      {project.evaluation && project.evaluation.length > 0 && (
        <Part
          index={next()}
          title="Evaluation"
          description="How the system was measured, and what the numbers showed."
        >
          <ol className="grid gap-5 sm:grid-cols-2">
            {project.evaluation.map((step, i) => (
              <Reveal as="li" key={step.title} delay={0.05 * (i % 2)} className="card p-6">
                <p className="font-mono text-xs text-accent">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-fg-muted">{step.body}</p>
              </Reveal>
            ))}
          </ol>
        </Part>
      )}

      {project.results && (
        <Part index={next()} title="Results" description="Documented figures for this project.">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-4">
            {project.results.map((result) => (
              <div key={result.label} className="flex flex-col-reverse bg-surface p-6">
                <dt className="mt-2 text-sm text-fg-muted">{result.label}</dt>
                <dd className="text-3xl font-semibold tracking-tight text-accent sm:text-4xl">
                  {result.value}
                </dd>
              </div>
            ))}
          </dl>
        </Part>
      )}

      {project.screenshots && project.screenshots.length > 0 && (
        <Part index={next()} title="Screenshots">
          <ul className="grid gap-5 sm:grid-cols-2">
            {project.screenshots.map((shot) => (
              <li key={shot.src} className="group overflow-hidden rounded-card border border-line">
                <Image
                  src={shot.src}
                  alt={shot.alt}
                  width={1200}
                  height={750}
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className="h-auto w-full transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
                />
              </li>
            ))}
          </ul>
        </Part>
      )}

      {project.links && project.links.length > 0 && (
        <Part index={next()} title="Links">
          <ul className="flex flex-wrap gap-3">
            {project.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-control border border-line px-4 py-2.5 text-sm font-medium hover:border-line-strong"
                >
                  {link.label} <ArrowUpRight className="size-4 text-accent" />
                </a>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </Container>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden className="mt-[0.75em] h-px w-3 shrink-0 bg-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Part({
  index,
  title,
  description,
  children,
}: {
  index: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={`part-${index}`}>
      <Reveal className="mb-8">
        <p className="font-mono text-xs text-accent">{index}</p>
        <h2 id={`part-${index}`} className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h2>
        {description && <p className="mt-2 text-fg-muted">{description}</p>}
      </Reveal>
      {children}
    </section>
  );
}

function Block({
  index,
  title,
  children,
}: {
  index: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal as="article" className="card p-6 sm:p-8">
      <p className="font-mono text-xs text-accent">{index}</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-4 leading-relaxed text-pretty text-fg-muted">{children}</div>
    </Reveal>
  );
}
