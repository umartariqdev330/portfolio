"use client";

import { motion } from "motion/react";
import { duration, ease } from "@/lib/motion";

/**
 * Fades and lifts content in once it scrolls into view.
 * Reduced-motion users get opacity only (handled by MotionConfig in providers).
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "article";
}) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: duration.medium, ease, delay }}
    >
      {children}
    </Component>
  );
}
