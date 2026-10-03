import { GraduationCap } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { education } from "@/data/education";

export function Education() {
  return (
    <Section id="education">
      <Container>
        <SectionHeading index="09" eyebrow="Academics" title="Education" />
        <ul className="grid gap-5 md:grid-cols-2">
          {education.map((item, i) => (
            <Reveal as="li" key={item.degree} delay={0.06 * i}>
              <article className="card flex h-full items-start gap-5 p-6 sm:p-8">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-bg text-accent">
                  <GraduationCap className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-mono text-xs text-fg-subtle">{item.period}</p>
                  <h3 className="mt-2 text-xl font-semibold tracking-tight">{item.degree}</h3>
                  <p className="mt-1 text-fg-muted">{item.institution}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {item.status && <Badge tone="accent">{item.status}</Badge>}
                    {item.detail && <Badge>{item.detail}</Badge>}
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
