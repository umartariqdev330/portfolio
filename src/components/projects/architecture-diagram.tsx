"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import type { Diagram, DiagramNode } from "@/types";
import { cn } from "@/lib/utils";

type Direction = "vertical" | "auto";

/**
 * Renders a pipeline diagram from data.
 * - "vertical": top to bottom at every width.
 * - "auto": vertical on small screens, left to right from the lg breakpoint.
 * Nodes with a `detail` can be selected to read what they do.
 */
export function ArchitectureDiagram({
  diagram,
  direction = "vertical",
  label,
  className,
}: {
  diagram: Diagram;
  direction?: Direction;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-10% 0px" });
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<DiagramNode | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const { stages } = diagram;
  const auto = direction === "auto";

  // Walk a highlight through the stages to suggest data moving through the system.
  const walking = inView && !reduceMotion && !selected;
  useEffect(() => {
    if (!walking) return;
    const id = setInterval(() => setActiveStage((s) => (s + 1) % stages.length), 1100);
    return () => clearInterval(id);
  }, [walking, stages.length]);

  return (
    <figure ref={ref} className={className}>
      <div
        role="group"
        aria-label={label}
        className={cn("flex flex-col items-stretch", auto && "lg:flex-row")}
      >
        {stages.map((stage, i) => (
          <Fragment key={i}>
            <div
              className={cn(
                "grid auto-cols-fr grid-flow-col",
                auto && "lg:min-w-0 lg:flex-1 lg:grid-flow-row lg:auto-rows-fr",
              )}
            >
              {stage.map((node) => {
                const isSelected = selected?.id === node.id;
                const isActive = walking && activeStage === i;
                return (
                  <div key={node.id} className="grid place-items-center p-1">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelected(isSelected ? null : node)}
                      className={cn(
                        "w-full max-w-56 rounded-lg border px-2.5 py-2.5 text-center font-mono text-[0.8rem] leading-snug text-balance transition-[color,background-color,border-color,box-shadow] duration-500 ease-out-expo",
                        "border-line-strong bg-surface-2 text-fg-muted hover:border-fg-subtle hover:text-fg",
                        isActive &&
                          "border-accent/50 text-fg shadow-[0_0_24px_-6px] shadow-accent/40",
                        isSelected && "border-accent bg-accent-soft text-accent",
                      )}
                    >
                      {node.label}
                    </button>
                  </div>
                );
              })}
            </div>
            {i < stages.length - 1 && (
              <Connector from={stage.length} to={stages[i + 1].length} auto={auto} />
            )}
          </Fragment>
        ))}
      </div>

      <figcaption
        aria-live="polite"
        className="mt-4 min-h-12 rounded-lg border border-dashed border-line px-4 py-3 text-sm text-fg-muted"
      >
        {selected ? (
          <>
            <span className="font-mono text-accent">{selected.label}</span>
            <span className="text-fg-subtle"> — </span>
            {selected.detail}
          </>
        ) : (
          <span className="text-fg-subtle">Select a component to see its role in the system.</span>
        )}
      </figcaption>
    </figure>
  );
}

/** Lines between two stages. Equal counts connect lane to lane, otherwise fan out / fan in. */
function Connector({ from, to, auto }: { from: number; to: number; auto: boolean }) {
  const pairs: [number, number][] = [];
  for (let a = 0; a < from; a++) {
    for (let b = 0; b < to; b++) {
      if (from === to && a !== b) continue;
      pairs.push([((a + 0.5) / from) * 100, ((b + 0.5) / to) * 100]);
    }
  }

  const vertical = pairs.map(([x1, x2]) => `M${x1} 0 C${x1} 50 ${x2} 50 ${x2} 100`);
  const horizontal = pairs.map(([y1, y2]) => `M0 ${y1} C50 ${y1} 50 ${y2} 100 ${y2}`);

  return (
    <>
      <Lines paths={vertical} className={cn("h-7 w-full", auto && "lg:hidden")} />
      {auto && <Lines paths={horizontal} className="hidden w-8 shrink-0 self-stretch lg:block" />}
    </>
  );
}

function Lines({ paths, className }: { paths: string[]; className: string }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className={className}>
      {paths.map((d) => (
        <g key={d} fill="none" vectorEffect="non-scaling-stroke">
          <path
            d={d}
            stroke="var(--color-line-strong)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={d}
            stroke="var(--color-accent)"
            strokeWidth={1.5}
            strokeDasharray="4 6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="animate-flow opacity-70"
          />
        </g>
      ))}
    </svg>
  );
}
