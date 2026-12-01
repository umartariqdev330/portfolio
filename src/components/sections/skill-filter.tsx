"use client";

import { useState } from "react";
import { skillCategories, skills } from "@/data/skills";
import type { SkillCategory } from "@/types";
import { cn } from "@/lib/utils";

type Filter = "All" | SkillCategory;
const filters: Filter[] = ["All", ...skillCategories];

export function SkillFilter() {
  const [filter, setFilter] = useState<Filter>("All");
  const visible = filter === "All" ? skills : skills.filter((skill) => skill.category === filter);

  return (
    <div className="bento-card p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="label">Technical Stack</p>
        <div
          role="group"
          aria-label="Filter skills by category"
          className="-mx-2 flex gap-1 overflow-x-auto rounded-full bg-surface-2/80 p-1 sm:mx-0 sm:flex-wrap"
        >
          {filters.map((item) => {
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150",
                  active
                    ? "bg-surface text-fg shadow-xs"
                    : "text-fg-muted hover:text-fg",
                )}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((skill) => (
          <li
            key={skill.name}
            className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/40 px-3.5 py-2.5 text-sm font-medium text-fg"
          >
            <span className="truncate">{skill.name}</span>
            {filter === "All" && (
              <span className="hidden shrink-0 font-mono text-[0.65rem] text-fg-subtle sm:inline">
                {skill.category}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        Showing {visible.length} skills{filter !== "All" && ` in ${filter}`}.
      </p>
    </div>
  );
}
