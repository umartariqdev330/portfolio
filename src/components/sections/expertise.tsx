import { Brain, Search, Server, Sparkles, Workflow, Zap } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { SceneSlot } from "@/components/three/scene-slot";
import { StaticNetwork } from "@/components/three/static-network";
import { Container } from "@/components/ui/container";
import { SceneFrame } from "@/components/ui/scene-frame";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { expertise } from "@/data/personal";

const icons = {
  sparkles: Sparkles,
  workflow: Workflow,
  search: Search,
  zap: Zap,
  brain: Brain,
  server: Server,
};

export function Expertise() {
  return (
    <Section id="expertise">
      <Container>
        <div className="mb-10 grid items-center gap-4 sm:mb-14 lg:grid-cols-[1fr_1.15fr]">
          <SectionHeading
            index="03"
            eyebrow="Expertise"
            title="What I Build"
            description="The areas I work across — from model behaviour to the backend systems that put it into production."
            className="mb-0 sm:mb-0"
          />
          <SceneFrame hint="Hover or tap a node">
            <SceneSlot
              scene="expertise"
              fallback={<StaticNetwork className="h-full w-full opacity-60" />}
              className="relative h-72 sm:h-80"
            />
          </SceneFrame>
        </div>
        <ul className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {expertise.map((area, i) => {
            const Icon = icons[area.icon];
            return (
              <Reveal
                as="li"
                key={area.title}
                delay={0.05 * (i % 3)}
                className="group relative bg-surface p-7 transition-colors duration-500 hover:bg-surface-2"
              >
                <div className="flex items-start justify-between">
                  <span className="grid size-11 place-items-center rounded-xl border border-line bg-bg text-accent transition-colors duration-500 group-hover:border-accent/40">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-mono text-xs text-fg-subtle">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold tracking-tight">{area.title}</h3>
                <ul className="mt-4 space-y-2 text-sm text-fg-muted">
                  {area.items.map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <span
                        aria-hidden
                        className="h-px w-3 bg-line-strong transition-all duration-500 group-hover:w-4 group-hover:bg-accent"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
