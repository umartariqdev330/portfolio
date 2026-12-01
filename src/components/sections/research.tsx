import { ArrowUpRight, BadgeCheck, FileText, Presentation, Trophy } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { AwardCards } from "@/components/sections/award-cards";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { achievements, hackathons, workshops } from "@/data/achievements";
import { certifications } from "@/data/certifications";
import { research } from "@/data/research";

export function Research() {
  return (
    <Section id="research">
      <Container>
        <SectionHeading
          index="03"
          eyebrow="Research & Recognition"
          title="Publications & Honors"
          description="Applied AI research across agentic RAG, LLM fine-tuning, and NLP — alongside academic distinctions, hackathons, and certifications."
        />

        {/* Publications Bento Grid */}
        <ul className="grid gap-4 lg:grid-cols-2">
          {research.map((item, i) => (
            <Reveal as="li" key={item.title} delay={0.04 * (i % 2)}>
              <article className="bento-card flex h-full flex-col p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="label">{item.area}</span>
                  {item.status ? (
                    <Badge tone="accent">{item.status}</Badge>
                  ) : (
                    <FileText className="size-4 text-fg-subtle" aria-hidden />
                  )}
                </div>

                <h3 className="mt-4 text-lg font-semibold tracking-tight text-balance text-fg">
                  {item.title}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-pretty text-fg-muted">
                  {item.description}
                </p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                  <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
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
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      Read paper <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </ul>

        {/* Honors & Awards */}
        <div id="achievements" className="mt-12 scroll-mt-24 space-y-10">
          <div>
            <p className="label mb-4">Honors &amp; Awards</p>
            <AwardCards awards={achievements} />
          </div>

          {/* Hackathons, Workshops & Certifications Bento Split */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="bento-card p-6">
              <p className="label mb-5">Hackathons &amp; Workshops</p>
              <ul className="divide-y divide-line">
                {hackathons.map((item) => (
                  <li key={item.name} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Trophy className="size-4 shrink-0 text-accent" aria-hidden />
                        <h4 className="text-sm font-semibold text-fg">{item.name}</h4>
                      </div>
                      <span className="shrink-0 font-mono text-[0.7rem] text-fg-subtle">
                        {item.date}
                      </span>
                    </div>
                    {item.result && (
                      <Badge tone="accent" className="mt-2.5">
                        {item.result}
                      </Badge>
                    )}
                    <p className="mt-2 text-sm leading-relaxed text-fg-muted">{item.summary}</p>
                  </li>
                ))}
                {workshops.map((item) => (
                  <li key={item.title} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Presentation className="size-4 shrink-0 text-accent" aria-hidden />
                        <h4 className="text-sm font-semibold text-fg">{item.title}</h4>
                      </div>
                      <span className="shrink-0 font-mono text-[0.7rem] text-fg-subtle">
                        {item.date}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-fg-subtle">
                      {item.role} · {item.organisation}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-fg-muted">
                      {item.highlights[0]}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bento-card p-6">
              <p className="label mb-5">Certifications</p>
              <ul className="divide-y divide-line">
                {certifications.map((cert) => (
                  <li
                    key={cert.title}
                    className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <BadgeCheck className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-fg">
                          {cert.href ? (
                            <a
                              href={cert.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:text-accent"
                            >
                              {cert.title}
                              <ArrowUpRight className="size-3.5 text-fg-subtle" aria-hidden />
                            </a>
                          ) : (
                            cert.title
                          )}
                        </p>
                        {cert.issuer && (
                          <p className="mt-0.5 text-xs text-fg-muted">{cert.issuer}</p>
                        )}
                      </div>
                    </div>
                    {cert.date && (
                      <span className="shrink-0 font-mono text-[0.7rem] text-fg-subtle">
                        {cert.date}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
