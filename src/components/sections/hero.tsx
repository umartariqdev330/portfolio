import { ArrowRight, Download, FileText, MapPin } from "lucide-react";
import { ArchitectureDiagram } from "@/components/projects/architecture-diagram";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SocialLinks } from "@/components/ui/social-links";
import { personal, systemDiagram } from "@/data/personal";
import { hasResume } from "@/lib/resume";

export function Hero() {
  const resumeReady = hasResume();

  return (
    <section
      id="hero"
      className="relative overflow-hidden pt-28 pb-16 sm:pt-36 lg:flex lg:min-h-[88dvh] lg:items-center lg:pb-20"
    >
      {/* Ambient background: fine grid + one slow gradient glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="bg-grid absolute inset-0" />
        <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 animate-drift rounded-full bg-[radial-gradient(closest-side,var(--glow-1),var(--glow-2)_55%,transparent)] blur-2xl" />
      </div>

      <Container className="relative grid items-center gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div>
          <div className="animate-rise">
            <p className="label inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/60 px-3 py-1.5">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              AI Engineering
              <span className="hidden text-line-strong sm:inline" aria-hidden>
                /
              </span>
              <span className="hidden text-fg-muted sm:inline">Generative AI · Agents · RAG</span>
            </p>
          </div>

          <div className="animate-rise" style={{ animationDelay: "50ms" }}>
            <h1 className="mt-7 text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              {personal.name}
            </h1>
          </div>
          <div className="animate-rise" style={{ animationDelay: "100ms" }}>
            <p className="text-gradient mt-4 text-2xl leading-tight font-medium tracking-tight sm:text-3xl">
              {personal.headline}
            </p>
          </div>
          <div className="animate-rise" style={{ animationDelay: "150ms" }}>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-fg-muted sm:text-lg">
              {personal.intro}
            </p>
          </div>

          <div
            style={{ animationDelay: "200ms" }}
            className="mt-9 flex animate-rise flex-col gap-3 sm:flex-row"
          >
            <ButtonLink href="/#work">
              View My Work
              <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </ButtonLink>
            <ButtonLink
              href={resumeReady ? personal.resumePath : "/resume"}
              variant="secondary"
              {...(resumeReady && { download: true })}
            >
              <Download className="size-4" />
              Download Resume
            </ButtonLink>
            <ButtonLink href="/resume" variant="ghost">
              <FileText className="size-4" />
              View Resume
            </ButtonLink>
          </div>

          <div
            style={{ animationDelay: "250ms" }}
            className="mt-10 flex animate-rise flex-wrap items-center gap-x-6 gap-y-4"
          >
            <SocialLinks />
            <p className="flex items-center gap-2 text-sm text-fg-subtle">
              <MapPin className="size-4" aria-hidden />
              {personal.location}
            </p>
          </div>
        </div>

        <div className="animate-rise" style={{ animationDelay: "150ms" }}>
          <div className="glass rounded-card p-2 shadow-card">
            <div className="flex items-center justify-between border-b border-line px-3 pt-1 pb-3">
              <div className="flex gap-1.5" aria-hidden>
                <span className="size-2.5 rounded-full bg-line-strong" />
                <span className="size-2.5 rounded-full bg-line-strong" />
                <span className="size-2.5 rounded-full bg-line-strong" />
              </div>
              <p className="font-mono text-xs text-fg-subtle">system.overview</p>
            </div>
            <div className="p-3 sm:p-5">
              <ArchitectureDiagram
                diagram={systemDiagram}
                label="How the AI systems I build fit together"
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
