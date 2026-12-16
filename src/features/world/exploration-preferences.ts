import type { LocationId } from "./locations";
import { clamp } from "./exploration-motion";

export type CameraPreferences = {
  sensitivity: number;
  invertY: boolean;
  reduceMotion: boolean;
  view: "third" | "first";
  clickToMove: boolean;
  skipArrival: boolean;
  volume: number;
};

export const defaults: CameraPreferences = {
  sensitivity: 1,
  invertY: false,
  reduceMotion: false,
  view: "third",
  clickToMove: true,
  skipArrival: true,
  volume: 0.45,
};

export function readPreferences(saved: unknown): CameraPreferences {
  if (typeof saved !== "object" || !saved) return defaults;
  const value = saved as Partial<CameraPreferences>;
  const range = (candidate: unknown, fallback: number, min: number, max: number) =>
    typeof candidate === "number" && Number.isFinite(candidate)
      ? clamp(candidate, min, max)
      : fallback;
  return {
    sensitivity: range(value.sensitivity, 1, 0.5, 1.8),
    invertY: value.invertY === true,
    reduceMotion: value.reduceMotion === true,
    view: value.view === "first" ? "first" : "third",
    clickToMove: value.clickToMove !== false,
    skipArrival: value.skipArrival !== false,
    volume: range(value.volume, defaults.volume, 0, 1),
  };
}

export const tours = {
  recruiter: {
    name: "Recruiter tour",
    detail: "Introduction, skills, experience, projects and contact.",
    stops: ["about", "skills", "experience", "projects", "contact"],
  },
  research: {
    name: "Research tour",
    detail: "Publications, academic work and technical methods.",
    stops: ["about", "research", "learning", "skills"],
  },
  client: {
    name: "Client tour",
    detail: "AI products, software engineering and ways to get in touch.",
    stops: ["projects", "experience", "contact"],
  },
  complete: {
    name: "Complete campus tour",
    detail: "A walk through all seven destinations.",
    stops: ["about", "skills", "projects", "research", "experience", "learning", "contact"],
  },
} as const satisfies Record<string, { name: string; detail: string; stops: readonly LocationId[] }>;

export type TourId = keyof typeof tours;
