"use client";

import { useState } from "react";
import { ProjectCard } from "@/components/projects/project-card";
import { projectDomains } from "@/data/projects";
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
        className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 shadow-xs"
      >
        {filters.map((item) => {
          const count =
            item === "All"
              ? projects.length
              : projects.filter((p) => p.domains.includes(item)).length;
          const active = filter === item;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150",
                active
                  ? "bg-fg text-bg"
                  : "text-fg-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <span>{item}</span>
              <span className={cn("font-mono text-[0.68rem]", active ? "text-bg/75" : "text-fg-subtle")}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        Showing {visible.length} {visible.length === 1 ? "project" : "projects"}
        {filter !== "All" && ` in ${filter}`}.
      </p>

      <ul className="mt-8 grid gap-5 md:grid-cols-2">
        {visible.map((project) => (
          <li key={project.slug}>
            <ProjectCard project={project} headingLevel="h2" />
          </li>
        ))}
      </ul>
    </>
  );
}
