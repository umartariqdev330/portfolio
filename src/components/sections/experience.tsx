import { Briefcase, ChevronDown, GraduationCap } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import type { Experience as ExperienceItem } from "@/types";
import { cn } from "@/lib/utils";

export function Experience() {
  return (
    <Section id="experience">
      <Container>
        <SectionHeading
          index="02"
          eyebrow="Background"
          title="Experience & Education"
          description="Production AI engineering in industry paired with university teaching and graduate research in Artificial Intelligence."
        />

        <ol className="grid gap-4">
          {experience.map((item, i) => (
            <Reveal as="li" key={`${item.company}-${item.role}`} delay={0.03 * i}>
              <ExperienceCard item={item} defaultOpen={i < 2} />
            </Reveal>
          ))}
        </ol>

        <div id="education" className="mt-12 scroll-mt-24">
          <p className="label mb-4">Education</p>
          <ul className="grid gap-4 md:grid-cols-2">
            {education.map((item, i) => (
              <Reveal as="li" key={item.degree} delay={0.04 * i}>
                <article className="bento-card flex h-full items-start gap-4 p-6">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
                    <GraduationCap className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-fg-subtle">{item.period}</p>
                    <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-fg">
                      {item.degree}
                    </h3>
                    <p className="mt-1 text-sm text-fg-muted">{item.institution}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {item.status && <Badge tone="accent">{item.status}</Badge>}
                      {item.detail && <Badge>{item.detail}</Badge>}
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

function ExperienceCard({ item, defaultOpen }: { item: ExperienceItem; defaultOpen: boolean }) {
  const hasDetails = item.highlights.length > 0;

  return (
    <article
      className={cn(
        "bento-card overflow-hidden",
        item.current && "border-line-strong ring-1 ring-accent/15",
      )}
    >
      {hasDetails ? (
        <details open={defaultOpen} className="group">
          <summary className="flex cursor-pointer items-start justify-between gap-4 p-5 sm:p-6">
            <RoleHeader item={item} />
            <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full border border-line bg-surface-2/70 text-fg-subtle transition-colors group-hover:text-fg">
              <ChevronDown
                aria-hidden
                className="size-4 transition-transform duration-300 group-open:rotate-180"
              />
            </span>
          </summary>

          <div className="border-t border-line bg-surface-2/25 px-5 py-5 sm:px-6">
            <ul className="space-y-2.5 text-sm leading-relaxed text-fg-muted">
              {item.highlights.map((point) => (
                <li key={point} className="flex gap-3">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            {item.tags.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Technologies">
                {item.tags.map((tag) => (
                  <li key={tag}>
                    <Badge>{tag}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <RoleHeader item={item} />
          {item.tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
              {item.tags.map((tag) => (
                <li key={tag}>
                  <Badge>{tag}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}

function RoleHeader({ item }: { item: ExperienceItem }) {
  return (
    <div className="flex items-start gap-4">
      <span
        className={cn(
          "mt-0.5 hidden size-10 shrink-0 place-items-center rounded-xl border sm:grid",
          item.current
            ? "border-accent/25 bg-accent-soft text-accent"
            : "border-line bg-surface-2 text-fg-muted",
        )}
      >
        <Briefcase className="size-4" aria-hidden />
      </span>
      <div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="text-base font-semibold tracking-tight text-fg sm:text-lg">{item.role}</h3>
          {item.current && <Badge tone="accent">Current</Badge>}
        </div>
        <p className="mt-1 text-sm text-fg-muted">
          <span className="font-medium text-fg/85">{item.company}</span>
          <span className="text-fg-subtle">
            {" "}
            · {item.location} · {item.start} — {item.end}
          </span>
        </p>
      </div>
    </div>
  );
}
