"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ProjectCard } from "@/components/projects/project-card";
import { projectDomains } from "@/data/projects";
import { ease } from "@/lib/motion";
import type { Project, ProjectDomain } from "@/types";
import { cn } from "@/lib/utils";

type Filter = "All" | ProjectDomain;
const filters: Filter[] = ["All", ...projectDomains];

export function ProjectGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const visible = filter === "All" ? projects : projects.filter((p) => p.domains.includes(filter));

  return (
    <>
      <div
        role="group"
        aria-label="Filter projects by area"
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {filters.map((item) => {
          const count =
            item === "All"
              ? projects.length
              : projects.filter((p) => p.domains.includes(item)).length;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={cn(
                "flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 font-mono text-xs tracking-wide transition-colors duration-150",
                filter === item
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-line text-fg-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {item}
              <span className="text-fg-subtle">{count}</span>
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        Showing {visible.length} {visible.length === 1 ? "project" : "projects"}
        {filter !== "All" && ` in ${filter}`}.
      </p>

      <ul className="mt-10 grid gap-5 md:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((project) => (
            <motion.li
              key={project.slug}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.35, ease }}
            >
              <ProjectCard project={project} headingLevel="h2" />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
