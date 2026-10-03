"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SceneSlot } from "@/components/three/scene-slot";
import { StaticNetwork } from "@/components/three/static-network";
import { Container } from "@/components/ui/container";
import { SceneFrame } from "@/components/ui/scene-frame";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { skillCategories, skills } from "@/data/skills";
import { ease } from "@/lib/motion";
import type { SkillCategory } from "@/types";
import { cn } from "@/lib/utils";

type Filter = "All" | SkillCategory;
const filters: Filter[] = ["All", ...skillCategories];

export function Skills() {
  const [filter, setFilter] = useState<Filter>("All");
  const visible = filter === "All" ? skills : skills.filter((skill) => skill.category === filter);

  return (
    <Section id="skills">
      <Container>
        <div className="mb-10 grid items-center gap-4 sm:mb-12 lg:grid-cols-[1fr_1.15fr]">
          <SectionHeading
            index="06"
            eyebrow="Skills"
            title="Technical Stack"
            description="Tools and techniques I use to take AI systems from prototype to production. Pick a category to light it up in the constellation."
            className="mb-0 sm:mb-0"
          />
          <SceneFrame hint="Hover or tap a technology">
            <SceneSlot
              scene="skills"
              highlight={filter === "All" ? null : filter}
              fallback={<StaticNetwork className="h-full w-full opacity-60" />}
              className="relative h-80 sm:h-96"
            />
          </SceneFrame>
        </div>

        <div
          role="group"
          aria-label="Filter skills by category"
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={cn(
                "min-h-10 shrink-0 rounded-full border px-4 font-mono text-xs tracking-wide transition-colors duration-150",
                filter === item
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-line text-fg-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {item}
            </button>
          ))}
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((skill) => (
              <motion.li
                key={skill.name}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3, ease }}
                className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 transition-colors duration-150 hover:border-line-strong"
              >
                <span className="text-sm font-medium">{skill.name}</span>
                <span className="hidden font-mono text-[0.68rem] text-fg-subtle sm:inline">
                  {skill.category}
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <p className="sr-only" aria-live="polite">
          Showing {visible.length} skills{filter !== "All" && ` in ${filter}`}.
        </p>
      </Container>
    </Section>
  );
}
