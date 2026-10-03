"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { cn } from "@/lib/utils";

/** A timeline rail whose accent line fills as the timeline scrolls through the viewport. */
export function ScrollRail({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  return (
    <span ref={ref} aria-hidden className={cn("absolute w-px bg-line-strong", className)}>
      <motion.span
        style={{ scaleY: reduceMotion ? 1 : scaleY }}
        className="absolute inset-0 origin-top bg-gradient-to-b from-accent to-accent/30"
      />
    </span>
  );
}
