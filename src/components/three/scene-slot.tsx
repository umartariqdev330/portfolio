"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import type { Quality, SceneProps } from "@/components/three/utils";
import { cn } from "@/lib/utils";

/** Soft glow shown while a scene's code downloads — no "Loading 3D…" text. */
function Placeholder() {
  return (
    <div className="absolute inset-0 animate-pulse-soft bg-[radial-gradient(closest-side,var(--glow-1),transparent)] opacity-60" />
  );
}

// Each scene is its own chunk; three.js is only downloaded when a scene is about to appear.
const scenes = {
  expertise: dynamic(() => import("@/components/three/expertise-scene"), {
    ssr: false,
    loading: Placeholder,
  }),
  skills: dynamic(() => import("@/components/three/technology-constellation"), {
    ssr: false,
    loading: Placeholder,
  }),
  project: dynamic(() => import("@/components/three/project-scene"), {
    ssr: false,
    loading: Placeholder,
  }),
  contact: dynamic(() => import("@/components/three/contact-scene"), {
    ssr: false,
    loading: Placeholder,
  }),
} satisfies Record<string, ComponentType<SceneProps>>;

export type SceneName = keyof typeof scenes;

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

function detectQuality(): Quality {
  const cores = navigator.hardwareConcurrency ?? 8;
  if (window.innerWidth < 768 || cores <= 4) return "low";
  if (window.innerWidth < 1024) return "medium";
  return "high";
}

/** If a scene throws (e.g. WebGL context failure), show the fallback instead of breaking the page. */
class SceneErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("[3d] scene disabled:", error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Where a 3D scene lives on the page. Decorative (aria-hidden) — every fact it shows also exists as HTML.
 * - loads the scene only when it approaches the viewport
 * - pauses rendering while offscreen
 * - static `fallback` when WebGL is missing or the scene fails
 * - `keepFallbackUntilReady`: show the fallback until the first 3D frame, then crossfade
 */
export function SceneSlot({
  scene,
  fallback,
  keepFallbackUntilReady = false,
  className,
  highlight,
  project,
}: {
  scene: SceneName;
  fallback?: ReactNode;
  keepFallbackUntilReady?: boolean;
  className?: string;
  highlight?: SceneProps["highlight"];
  project?: SceneProps["project"];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const [status, setStatus] = useState<"waiting" | "ready" | "unsupported" | "failed">("waiting");
  const [visible, setVisible] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [quality, setQuality] = useState<Quality>("high");
  const reducedMotion = useReducedMotion() ?? false;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (!entry.isIntersecting || started.current) return;
        started.current = true;
        setQuality(detectQuality());
        setStatus(hasWebGL() ? "ready" : "unsupported");
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const Scene = scenes[scene];
  const failed = status === "unsupported" || status === "failed";
  const showFallback = failed || (keepFallbackUntilReady && !drawn);

  return (
    <div ref={ref} aria-hidden className={cn("isolate", className)}>
      {fallback && (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-700",
            showFallback ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          {fallback}
        </div>
      )}
      {status === "ready" && (
        <div className="absolute inset-0">
          <SceneErrorBoundary onError={() => setStatus("failed")}>
            <Scene
              active={visible}
              reducedMotion={reducedMotion}
              quality={quality}
              highlight={highlight}
              project={project}
              onReady={() => setDrawn(true)}
            />
          </SceneErrorBoundary>
        </div>
      )}
    </div>
  );
}
