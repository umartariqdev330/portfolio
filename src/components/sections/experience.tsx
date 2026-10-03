import { ChevronDown } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ScrollRail } from "@/components/animations/scroll-rail";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { experience } from "@/data/experience";
import type { Experience as ExperienceItem } from "@/types";
import { cn } from "@/lib/utils";

export function Experience() {
  return (
    <Section id="experience">
      <Container>
        <SectionHeading
          index="05"
          eyebrow="Career"
          title="Experience"
          description="Industry AI engineering alongside teaching data science at university."
        />

        <ol className="relative">
          {/* Timeline rail — fills as you scroll */}
          <ScrollRail className="top-2 bottom-2 left-[7px] md:left-[calc(9rem+7px)]" />
          {experience.map((item, i) => (
            <Reveal
              as="li"
              key={`${item.company}-${item.role}`}
              delay={0.04 * i}
              className="relative pb-6 last:pb-0"
            >
              <TimelineItem item={item} defaultOpen={i === 0} />
            </Reveal>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

function TimelineItem({ item, defaultOpen }: { item: ExperienceItem; defaultOpen: boolean }) {
  const hasDetails = item.highlights.length > 0;

  return (
    <div className="grid gap-3 pl-8 md:grid-cols-[9rem_1fr] md:gap-8 md:pl-0">
      <p className="font-mono text-xs leading-6 text-fg-subtle md:pt-5 md:pr-6 md:text-right">
        {item.start} <span className="md:hidden">—</span>{" "}
        <span className="md:block">
          <span className="hidden md:inline">— </span>
          {item.end}
        </span>
      </p>

      <span
        aria-hidden
        className={cn(
          "absolute top-1.5 left-0 size-[15px] rounded-full border-2 md:top-6.5 md:left-36",
          item.current
            ? "border-accent bg-bg shadow-[0_0_0_4px_var(--color-accent-soft)]"
            : "border-line-strong bg-surface-2",
        )}
      />

      <div className={item.current ? "card" : "rounded-card border border-line"}>
        {hasDetails ? (
          <details open={defaultOpen} className="group">
            <summary className="flex cursor-pointer items-start justify-between gap-4 p-5 sm:p-6">
              <Header item={item} />
              <ChevronDown
                aria-hidden
                className="mt-1 size-5 shrink-0 text-fg-subtle transition-transform duration-500 group-open:rotate-180"
              />
            </summary>
            <div className="px-5 pb-6 sm:px-6">
              <ul className="space-y-2.5 text-fg-muted">
                {item.highlights.map((point) => (
                  <li key={point} className="flex gap-3 leading-relaxed">
                    <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-accent" />
                    {point}
                  </li>
                ))}
              </ul>
              <Tags tags={item.tags} />
            </div>
          </details>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <Header item={item} />
            {item.tags.length > 0 && <Tags tags={item.tags} className="mt-0" />}
          </div>
        )}
      </div>
    </div>
  );
}

function Header({ item }: { item: ExperienceItem }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className={cn("font-semibold tracking-tight", item.current ? "text-xl" : "text-lg")}>
          {item.role}
        </h3>
        {item.current && <Badge tone="accent">Current</Badge>}
      </div>
      <p className="mt-1 text-fg-muted">
        {item.company}
        <span className="text-fg-subtle"> · {item.location}</span>
      </p>
    </div>
  );
}

function Tags({ tags, className }: { tags: string[]; className?: string }) {
  return (
    <ul className={cn("mt-5 flex flex-wrap gap-2", className)} aria-label="Technologies">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge>{tag}</Badge>
        </li>
      ))}
    </ul>
  );
}
