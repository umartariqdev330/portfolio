import { ArrowUpRight, FileText } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { research } from "@/data/research";

export function Research() {
  return (
    <Section id="research">
      <Container>
        <SectionHeading
          index="07"
          eyebrow="Research"
          title="Research & Publications"
          description="Research spanning agentic RAG, the systems side of LLM fine-tuning, NLP for mental health, and machine learning for network security."
        />

        <ul className="grid gap-5 lg:grid-cols-2">
          {research.map((item, i) => (
            <Reveal as="li" key={item.title} delay={0.06 * i}>
              <article className="card flex h-full flex-col p-6 sm:p-8">
                <div className="flex items-center justify-between gap-4">
                  <p className="label">{item.area}</p>
                  {item.status ? (
                    <Badge tone="accent" className="shrink-0">
                      {item.status}
                    </Badge>
                  ) : (
                    <FileText className="size-5 shrink-0 text-fg-subtle" aria-hidden />
                  )}
                </div>
                <h3 className="mt-5 text-xl font-semibold tracking-tight text-balance">
                  {item.title}
                </h3>
                <p className="mt-4 leading-relaxed text-pretty text-fg-muted">{item.description}</p>
                <ul className="mt-6 flex flex-wrap gap-2 pt-1" aria-label="Topics">
                  {item.topics.map((topic) => (
                    <li key={topic}>
                      <Badge>{topic}</Badge>
                    </li>
                  ))}
                </ul>
                {item.href && (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center gap-1.5 self-start text-sm font-medium text-accent"
                  >
                    Read publication <ArrowUpRight className="size-4" />
                  </a>
                )}
              </article>
            </Reveal>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
