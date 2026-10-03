"use client";

import { MotionConfig } from "motion/react";

export function Providers({ children }: { children: React.ReactNode }) {
  // "user" = respect prefers-reduced-motion: transforms are dropped, opacity is kept.
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
