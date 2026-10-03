"use client";

import { useRef } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Subtle 3D tilt + lift that follows the mouse (max `degrees` either way) and eases back on leave.
 * Mouse only — touch devices and reduced-motion users get the static card.
 */
export function Tilt({
  children,
  className,
  degrees = 4,
}: {
  children: React.ReactNode;
  className?: string;
  degrees?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  function onPointerMove(e: React.PointerEvent) {
    const element = ref.current;
    if (!element || e.pointerType !== "mouse" || reduceMotion) return;
    const box = element.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    element.style.transform = `perspective(1100px) rotateX(${-y * degrees}deg) rotateY(${x * degrees}deg) translateY(-4px)`;
  }

  function onPointerLeave() {
    if (ref.current) ref.current.style.transform = "";
  }

  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={cn("h-full transition-transform duration-300 ease-out-expo", className)}
    >
      {children}
    </div>
  );
}
