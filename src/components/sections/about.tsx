import Image from "next/image";
import { Reveal } from "@/components/animations/reveal";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { about, personal } from "@/data/personal";

const facts = [
  {
    label: "Current Role",
    value: `${personal.currentRole.title} — ${personal.currentRole.company}`,
  },
  { label: "Education", value: "MS Artificial Intelligence" },
  { label: "Base", value: personal.location },
];

export function About() {
  return (
    <Section id="about" className="overflow-x-clip">
      <Container>
        <SectionHeading index="02" eyebrow="About" title="About Me" />
        <div className="grid gap-12 md:grid-cols-[0.9fr_1.2fr] lg:gap-16">
          <Reveal className="mx-auto w-full max-w-sm md:max-w-none">
            <Portrait />
          </Reveal>

          <div className="space-y-10">
            <Reveal className="space-y-5 text-lg leading-relaxed text-pretty text-fg-muted">
              {about.map((paragraph, i) => (
                <p
                  key={i}
                  className={i === 0 ? "text-xl text-fg sm:text-2xl sm:leading-snug" : undefined}
                >
                  {paragraph}
                </p>
              ))}
            </Reveal>

            <Reveal delay={0.1}>
              <dl className="grid gap-px overflow-hidden rounded-card border border-line bg-line shadow-card sm:grid-cols-2">
                {facts.map((fact) => (
                  <div key={fact.label} className="bg-surface px-6 py-5">
                    <dt className="label">{fact.label}</dt>
                    <dd className="mt-2 font-medium">{fact.value}</dd>
                  </div>
                ))}
                <div className="bg-surface px-6 py-5">
                  <dt className="label">Focus</dt>
                  <dd className="mt-3 flex flex-wrap gap-2">
                    {personal.focus.map((item) => (
                      <Badge key={item} tone="accent">
                        {item}
                      </Badge>
                    ))}
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </div>
      </Container>
    </Section>
  );
}

function Portrait() {
  return (
    <figure className="group relative mr-3 mb-3">
      {/* Offset frame and glow give the photo depth without competing with it */}
      <div
        aria-hidden
        className="absolute inset-0 translate-x-3 translate-y-3 rounded-card border border-accent/30 transition-transform duration-700 ease-out-expo group-hover:translate-x-4 group-hover:translate-y-4"
      />
      <div
        aria-hidden
        className="absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(closest-side,var(--glow-1),transparent)] blur-2xl"
      />

      <div className="relative overflow-hidden rounded-card border border-line-strong bg-surface-2 shadow-card">
        <Image
          src={personal.portrait}
          alt={`Portrait of ${personal.name}`}
          width={730}
          height={973}
          sizes="(min-width: 1024px) 440px, (min-width: 768px) 40vw, 384px"
          className="aspect-[3/4] h-auto w-full object-cover object-top transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
        />
        <figcaption className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
          <span>
            <span className="block font-semibold tracking-tight">{personal.name}</span>
            <span className="block text-sm text-white/75">
              {personal.role} · {personal.currentRole.company}
            </span>
          </span>
          <span className="shrink-0 rounded-full border border-white/25 bg-black/30 px-2.5 py-1 font-mono text-[0.7rem] tracking-wide text-white/85 backdrop-blur-md">
            Lahore, PK
          </span>
        </figcaption>
      </div>
    </figure>
  );
}
