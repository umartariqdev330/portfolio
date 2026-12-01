import {
  ArrowUpRight,
  Brain,
  Database,
  Gauge,
  GitBranch,
  Search,
  Server,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { SkillFilter } from "@/components/sections/skill-filter";
import { GithubIcon } from "@/components/ui/brand-icons";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { expertise, exploring, personal } from "@/data/personal";

const icons = {
  sparkles: Sparkles,
  workflow: Workflow,
  search: Search,
  zap: Zap,
  brain: Brain,
  server: Server,
};

const engineeringPillars = [
  {
    step: "01",
    title: "Grounded Retrieval & Context",
    summary:
      "Designing hybrid search, chunking strategies, and embedding pipelines so models answer from verified domain data instead of guessing.",
    icon: Database,
    tags: ["RAG", "Embeddings", "Vector Search"],
  },
  {
    step: "02",
    title: "Agentic Orchestration",
    summary:
      "Building deterministic tool-calling flows, multi-agent routing, and structured outputs using LangGraph, LangChain, and MCP.",
    icon: GitBranch,
    tags: ["LangGraph", "Tool Calling", "MCP"],
  },
  {
    step: "03",
    title: "Production APIs & Evaluation",
    summary:
      "Wrapping LLM systems in resilient FastAPI / Django services with guardrails, latency budgets, and repeatable evaluation loops.",
    icon: Gauge,
    tags: ["FastAPI", "Docker", "Guardrails"],
  },
] as const;

export function Skills() {
  return (
    <Section id="skills">
      <Container>
        <SectionHeading
          index="04"
          eyebrow="Capabilities & Stack"
          title="Engineering & Technical Stack"
          description="Core AI domains, production tools, and the principles I use to take intelligent systems from prototype to production."
        />

        {/* Core Capabilities Bento Grid */}
        <div id="expertise" className="scroll-mt-24">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {expertise.map((area, i) => {
              const Icon = icons[area.icon];
              return (
                <Reveal as="li" key={area.title} delay={0.03 * (i % 3)}>
                  <article className="bento-card flex h-full flex-col p-6">
                    <div className="flex items-center justify-between">
                      <span className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="font-mono text-xs text-fg-subtle">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold tracking-tight text-fg">
                      {area.title}
                    </h3>
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {area.items.map((item) => (
                        <li
                          key={item}
                          className="rounded-full border border-line bg-surface-2/60 px-2.5 py-0.5 text-xs text-fg-muted"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              );
            })}
          </ul>
        </div>

        {/* Interactive Technical Stack Card */}
        <div className="mt-6">
          <SkillFilter />
        </div>

        {/* How I Engineer AI Systems */}
        <div id="approach" className="mt-12 scroll-mt-24">
          <div className="mb-4 flex items-center justify-between gap-4">
            <p className="label">How I Engineer AI Systems</p>
            <a
              href={personal.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted transition-colors hover:text-fg"
            >
              <GithubIcon className="size-4" aria-hidden />
              Explore on GitHub
              <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          </div>

          <ul className="grid gap-4 md:grid-cols-3">
            {engineeringPillars.map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <Reveal as="li" key={pillar.title} delay={0.04 * i}>
                  <article className="bento-card flex h-full flex-col p-6">
                    <div className="flex items-center justify-between">
                      <span className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="font-mono text-xs text-fg-subtle">{pillar.step}</span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold tracking-tight text-fg">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-fg-muted">{pillar.summary}</p>
                    <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
                      {pillar.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-full border border-line bg-surface-2/60 px-2.5 py-0.5 font-mono text-[0.7rem] text-fg-muted"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  </article>
                </Reveal>
              );
            })}
          </ul>
        </div>

        {/* Currently Exploring Pill Bar */}
        <div className="bento-card mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="label shrink-0">Currently Exploring</p>
          <ul className="flex flex-wrap gap-1.5">
            {exploring.map((topic) => (
              <li
                key={topic}
                className="rounded-full border border-line bg-surface-2/70 px-3 py-1 text-xs font-medium text-fg-muted"
              >
                {topic}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}
