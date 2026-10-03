"use client";

import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { SceneProps } from "@/components/three/utils";
import { cn } from "@/lib/utils";

/**
 * The one Canvas setup every scene uses:
 * - pixel ratio capped (lower on weaker devices)
 * - renders only while on screen; reduced motion renders on demand (static composition)
 * - transparent, so the page background and theme show through
 * - fades in once the first frame is ready
 */
export function SceneCanvas({
  active,
  reducedMotion,
  quality,
  interactive = false,
  cameraZ = 7,
  onReady,
  children,
}: SceneProps & { interactive?: boolean; cameraZ?: number; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  return (
    <Canvas
      className={cn("transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}
      style={{ pointerEvents: interactive ? "auto" : "none", touchAction: "pan-y" }}
      dpr={quality === "high" ? [1, 1.5] : [1, 1.25]}
      frameloop={!active ? "never" : reducedMotion ? "demand" : "always"}
      gl={{ antialias: quality !== "low", alpha: true, powerPreference: "low-power" }}
      camera={{ fov: 45, position: [0, 0, cameraZ], near: 0.1, far: 50 }}
      onCreated={() => {
        setReady(true);
        onReady?.();
      }}
    >
      {children}
    </Canvas>
  );
}
