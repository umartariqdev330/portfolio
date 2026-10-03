"use client";

import { useEffect, useMemo, useState } from "react";
import { CanvasTexture, Vector3 } from "three";

export { seededRandom } from "@/components/three/random";

/* ---------- Scene contract ---------- */

export type Quality = "low" | "medium" | "high";

/** Props every scene receives from SceneSlot. */
export type SceneProps = {
  /** False while the scene is offscreen — rendering pauses. */
  active: boolean;
  reducedMotion: boolean;
  quality: Quality;
  /** Skills scene: category to highlight. */
  highlight?: string | null;
  /** Project scene: the pipeline to draw. */
  project?: { stages: { id: string; label: string }[][]; visual: string };
  /** Called once the first frame is on screen (lets a static fallback crossfade out). */
  onReady?: () => void;
};

/** Scales particle / node counts to the device. */
export const density: Record<Quality, number> = { low: 0.4, medium: 0.7, high: 1 };

/** Nodes on a flat orbit (alternating slightly above/below), widened on x for landscape frames. */
export function orbitPoints(count: number, radius: number, widen = 1.45) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return new Vector3(
      Math.cos(angle) * radius * widen,
      i % 2 ? 0.38 : -0.38,
      Math.sin(angle) * radius,
    );
  });
}

/* ---------- Theme colors (read from the site's CSS tokens) ---------- */

export type ThemeColors = {
  fg: string;
  muted: string;
  subtle: string;
  accent: string;
  signal: string;
  dark: boolean;
};

function readColors(): ThemeColors {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    fg: token("--color-fg"),
    muted: token("--color-fg-muted"),
    subtle: token("--color-fg-subtle"),
    accent: token("--color-accent"),
    signal: token("--color-signal"),
    dark: document.documentElement.dataset.theme === "dark",
  };
}

/** Theme tokens as colors; updates live when the visitor toggles the theme. */
export function useThemeColors() {
  const [colors, setColors] = useState(readColors);
  useEffect(() => {
    const observer = new MutationObserver(() => setColors(readColors()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  return colors;
}

/* ---------- Pointer + scroll (one shared listener, no React re-renders) ---------- */

const pointer = { x: 0, y: 0 };
let listening = false;

/** Normalised mouse position (-1..1). Touch input is ignored so mobile never depends on it. */
export function usePointer() {
  useEffect(() => {
    if (listening) return;
    listening = true;
    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      },
      { passive: true },
    );
  }, []);
  return pointer;
}

/* ---------- Soft round sprite for points ---------- */

export function useDotTexture() {
  const texture = useMemo(() => {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.8)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
