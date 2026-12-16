import type { LocationId } from "./locations";
import type { Point } from "./exploration-motion";
import type { Diagram } from "@/types";
import type { TownDayPeriod } from "./town-sky";

export type Station = {
  id: string;
  title: string;
  sign?: string;
  exhibit?: {
    kicker?: string;
    caption?: string;
    labels?: readonly string[];
    diagram?: Diagram;
    image?: { src: string; alt: string };
  };
  guide?: { role: string; palette: "clay" | "teal" | "slate" };
};
export type StationRegistry = Record<LocationId, Station[]>;
export type Lighting = "day" | "evening" | "night";
export type CampusFilm = "lookout" | "projects" | "research";
export type WorldPrompt = { id: string; action: string; label: string; detail?: string };
export type PlayerSnapshot = Point & { heading: number; speed: number; distance: number | null };
export type WorldClock = { hour: number; period: TownDayPeriod };
export type WorldTransport = "foot" | "bicycle" | "shuttle";
export type RouteStatus = "marked" | "walking" | "arrived" | "stopped" | "blocked";
export type RouteUpdate = { status: RouteStatus; points: readonly Point[] };
