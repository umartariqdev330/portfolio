import { BadgeCheck, Presentation, Trophy } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { AwardCards } from "@/components/sections/award-cards";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { achievements, hackathons, workshops } from "@/data/achievements";
import { certifications } from "@/data/certifications";

export function Achievements() {
  return (
    <Section id="achievements">
      <Container>
        <SectionHeading index="10" eyebrow="Recognition" title="Achievements & Certifications" />

        <AwardCards awards={achievements} />

        <SubHeading>Hackathons</SubHeading>
        <ul className="grid gap-5 md:grid-cols-2">
          {hackathons.map((item, i) => (
            <Reveal as="li" key={item.name} delay={0.06 * i}>
              <article className="card flex h-full flex-col p-6">
                <div className="flex items-start justify-between gap-4">
                  <Trophy className="size-5 shrink-0 text-accent" aria-hidden />
                  <span className="font-mono text-xs text-fg-subtle">{item.date}</span>
                </div>
                <h4 className="mt-4 text-lg font-semibold tracking-tight">{item.name}</h4>
                {item.result && (
                  <Badge tone="accent" className="mt-3 self-start">
                    {item.result}
                  </Badge>
                )}
                <p className="mt-3 leading-relaxed text-fg-muted">{item.summary}</p>
                <ul className="mt-auto flex flex-wrap gap-2 pt-5" aria-label="Technologies">
                  {item.tags.map((tag) => (
                    <li key={tag}>
                      <Badge>{tag}</Badge>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </ul>

        <div className="grid gap-x-5 lg:grid-cols-2">
          <div>
            <SubHeading>Certifications</SubHeading>
            <ul className="grid gap-3">
              {certifications.map((cert) => (
                <Reveal as="li" key={cert.title}>
                  <div className="flex items-center gap-4 rounded-xl border border-line bg-surface px-5 py-4">
                    <BadgeCheck className="size-5 shrink-0 text-accent" aria-hidden />
                    <div className="min-w-0">
                      <p className="font-medium">
                        {cert.href ? (
                          <a
                            href={cert.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link-underline"
                          >
                            {cert.title}
                          </a>
                        ) : (
                          cert.title
                        )}
                      </p>
                      {(cert.issuer || cert.date) && (
                        <p className="text-sm text-fg-muted">
                          {[cert.issuer, cert.date].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>

          <div>
            <SubHeading>Workshops</SubHeading>
            <ul className="grid gap-3">
              {workshops.map((item) => (
                <Reveal as="li" key={item.title}>
                  <article className="card p-6">
                    <div className="flex items-start justify-between gap-4">
                      <Presentation className="size-5 shrink-0 text-accent" aria-hidden />
                      <span className="font-mono text-xs text-fg-subtle">{item.date}</span>
                    </div>
                    <h4 className="mt-4 text-lg font-semibold tracking-tight">{item.title}</h4>
                    <p className="mt-1 text-sm text-fg-muted">
                      {item.role} · {item.organisation}
                    </p>
                    <ul className="mt-4 space-y-2.5 text-fg-muted">
                      {item.highlights.map((point) => (
                        <li key={point} className="flex gap-3 leading-relaxed">
                          <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-accent" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </Section>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="label mt-14 mb-5">{children}</h3>;
}
