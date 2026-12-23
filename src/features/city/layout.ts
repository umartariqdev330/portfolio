import type { LocationId } from "@/features/world/locations";
import type { Collider, Point } from "@/features/world/exploration-motion";

/**
 * The city plan. Everything in the 3D world, the collision set and the minimap is generated
 * from this file, so the three always agree. Units are metres; x runs east, z runs south
 * (north is -z). Every solid is axis aligned, which keeps collision exact and predictable.
 */

export type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
export const rect = (x: number, z: number, width: number, depth: number): Rect => ({
  minX: x - width / 2,
  maxX: x + width / 2,
  minZ: z - depth / 2,
  maxZ: z + depth / 2,
});
export const inside = (r: Rect, x: number, z: number, pad = 0) =>
  x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad;

/** Walkable world. The bay lies south of the shore line. */
export const world: Rect = { minX: -126, maxX: 126, minZ: -116, maxZ: 104 };
export const shoreZ = 79;
export const spawn = { x: 0, z: 70, heading: 0 };

export const ROAD = 10;
export type Road = Rect & { axis: "x" | "z"; name: string };
const roadX = (name: string, z: number, minX: number, maxX: number): Road => ({ name, axis: "x", minX, maxX, minZ: z - ROAD / 2, maxZ: z + ROAD / 2 });
const roadZ = (name: string, x: number, minZ: number, maxZ: number): Road => ({ name, axis: "z", minX: x - ROAD / 2, maxX: x + ROAD / 2, minZ, maxZ });

export const roads: Road[] = [
  roadX("Harbor Street", 45, -126, 60),
  roadX("Central Street", 0, -126, 60),
  roadX("North Street", -45, -126, 60),
  roadZ("West Avenue", -55, -116, 50),
  roadZ("East Avenue", 55, -116, 50),
];

/** The car loop runs anticlockwise around the central district, 2.5 m inside each road's centre. */
export const carLoop: Point[] = [
  { x: -52.5, z: 42.5 },
  { x: 52.5, z: 42.5 },
  { x: 52.5, z: -42.5 },
  { x: -52.5, z: -42.5 },
];

/** Zebra crossings where the pedestrian boulevard and the waterfront path cross streets. */
export const crossings: Rect[] = [
  rect(0, 45, 8, ROAD),
  rect(0, 0, 8, ROAD),
  rect(0, -45, 8, ROAD),
  rect(-55, 22, ROAD, 6),
  rect(55, 22, ROAD, 6),
  rect(55, -22, ROAD, 6),
];

/** Paved areas (drawn over grass). */
export const plazas: Rect[] = [
  { minX: -126, maxX: 126, minZ: 52, maxZ: shoreZ }, // waterfront promenade
  { minX: -8, maxX: 8, minZ: -116, maxZ: 52 }, // central boulevard
  { minX: -16, maxX: 16, minZ: 8, maxZ: 37 }, // Nexus Square
  { minX: -22, maxX: 22, minZ: -100, maxZ: -56 }, // tower plaza
  { minX: -44, maxX: -14, minZ: -40, maxZ: -6 }, // innovation tower forecourt
  { minX: 14, maxX: 44, minZ: -40, maxZ: -6 },
  { minX: -44, maxX: -14, minZ: 6, maxZ: 38 },
  { minX: 14, maxX: 44, minZ: 6, maxZ: 38 },
  { minX: -118, maxX: -68, minZ: -40, maxZ: -6 }, // makerspace yard
];

/** Sidewalk ribbons along every road. */
export const SIDEWALK = 3.5;
export const sidewalks: Rect[] = roads.flatMap((road) =>
  road.axis === "x"
    ? [
        { minX: road.minX, maxX: road.maxX, minZ: road.minZ - SIDEWALK, maxZ: road.minZ },
        { minX: road.minX, maxX: road.maxX, minZ: road.maxZ, maxZ: road.maxZ + SIDEWALK },
      ]
    : [
        { minX: road.minX - SIDEWALK, maxX: road.minX, minZ: road.minZ, maxZ: road.maxZ },
        { minX: road.maxX, maxX: road.maxX + SIDEWALK, minZ: road.minZ, maxZ: road.maxZ },
      ],
);

export const park: Rect = { minX: -122, maxX: -64, minZ: 5, maxZ: 38 };
export const pond = { x: -96, z: 21, rx: 12, rz: 7 };
export const sportsPark: Rect = { minX: 66, maxX: 124, minZ: -112, maxZ: 50 };

export type Facade = "glass" | "ribbon" | "stone" | "dark" | "warm";
export type Landmark = {
  id: LocationId;
  name: string;
  tagline: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  /** Entrance on the building face, and the heading a visitor faces when walking in. */
  door: Point & { heading: number };
  accent: string;
};

/** The seven portfolio buildings. Doors face the boulevard or the promenade. */
export const landmarks: Landmark[] = [
  {
    id: "about",
    name: "Welcome Center",
    tagline: "Meet Umar",
    x: -24, z: 64, width: 22, depth: 12, height: 8,
    door: { x: -13, z: 64, heading: -Math.PI / 2 },
    accent: "#3fd0ee",
  },
  {
    id: "learning",
    name: "Academy & Library",
    tagline: "Education and recognition",
    x: -30, z: 22, width: 24, depth: 22, height: 15,
    door: { x: -18, z: 22, heading: -Math.PI / 2 },
    accent: "#ffcf7a",
  },
  {
    id: "experience",
    name: "Career Headquarters",
    tagline: "Engineering and teaching experience",
    x: 30, z: 22, width: 22, depth: 20, height: 27,
    door: { x: 19, z: 22, heading: Math.PI / 2 },
    accent: "#ff8a5c",
  },
  {
    id: "projects",
    name: "AI Innovation Tower",
    tagline: "AI, voice and software projects",
    x: -30, z: -23, width: 22, depth: 22, height: 52,
    door: { x: -19, z: -23, heading: -Math.PI / 2 },
    accent: "#3fd0ee",
  },
  {
    id: "research",
    name: "Research Institute",
    tagline: "Papers on agentic RAG, NLP and LLM systems",
    x: 30, z: -23, width: 24, depth: 22, height: 24,
    door: { x: 18, z: -23, heading: Math.PI / 2 },
    accent: "#9b8cff",
  },
  {
    id: "skills",
    name: "Tech Makerspace",
    tagline: "Tools and methods behind the work",
    x: -93, z: -23, width: 30, depth: 20, height: 11,
    door: { x: -78, z: -23, heading: -Math.PI / 2 },
    accent: "#7cf0a0",
  },
  {
    id: "contact",
    name: "Communication Tower",
    tagline: "Get in touch",
    x: 0, z: -84, width: 14, depth: 14, height: 70,
    door: { x: 0, z: -77, heading: 0 },
    accent: "#ff5f8a",
  },
];

/** Background towers that build the skyline. Not enterable. */
export type Tower = Rect & { height: number; facade: Facade };
const tower = (x: number, z: number, w: number, d: number, height: number, facade: Facade): Tower => ({ ...rect(x, z, w, d), height, facade });
export const towers: Tower[] = [
  tower(-34, -72, 18, 16, 44, "dark"),
  tower(-34, -100, 18, 14, 62, "glass"),
  tower(34, -70, 18, 18, 38, "ribbon"),
  tower(34, -100, 18, 14, 56, "dark"),
  tower(-80, -72, 22, 18, 34, "stone"),
  tower(-108, -72, 16, 18, 48, "glass"),
  tower(-80, -100, 22, 14, 28, "ribbon"),
  tower(-108, -100, 16, 14, 40, "dark"),
  tower(-80, 64, 16, 10, 9, "warm"),
  tower(-104, 64, 18, 10, 11, "warm"),
  tower(30, 64, 18, 10, 9, "warm"),
];

/** Sports park facilities. */
export const pitch = { x: 95, z: -86, width: 26, length: 40, goalWidth: 6.4, goalHeight: 2.3 };
export const court = { x: 95, z: -44, width: 16, length: 15, hoop: { x: 95, y: 3.05, z: -50.2 } };
export const lane = { z: -18, startX: 74, endX: 112, width: 1.9, foulX: 78, headPinX: 104 };
export const parkour: (Rect & { top: number })[] = [
  { ...rect(78, 18, 3, 3), top: 0.6 },
  { ...rect(82.5, 18, 3, 3), top: 1.4 },
  { ...rect(87.5, 18.5, 3, 3), top: 2.2 },
  { ...rect(92.5, 19.5, 3, 3), top: 2.9 },
  { ...rect(97.5, 21.5, 3.2, 3.2), top: 3.6 },
  { ...rect(102, 25, 3, 3), top: 4.3 },
  { ...rect(106.5, 28.5, 3, 3), top: 4.9 },
  { ...rect(110, 33.5, 4.5, 4.5), top: 5.5 },
];
export const parkourStart = rect(73.5, 18, 3.5, 3.5);
export const parkourFinish = parkour[parkour.length - 1];

/** The Neural Core sits in the reflecting pool at the heart of Nexus Square. */
export const pool = rect(0, 22, 14, 10);
export const neuralCore = { x: 0, z: 22 };

export const insightSpots: Point[] = [
  { x: 6, z: 66 },
  { x: -40, z: 58 },
  { x: -95, z: 32 },
  { x: -96, z: -40 },
  { x: -3, z: -60 },
  { x: 47, z: -2 },
  { x: 47, z: 50 },
  { x: 74, z: -64 },
  { x: 110, z: 33.5 },
  { x: 72, z: 74 },
];

export type GameId = "football" | "basketball" | "bowling" | "parkour" | "volley";
export const games: { id: GameId; name: string; x: number; z: number; zone: Rect; how: string }[] = [
  { id: "football", name: "Football Pitch", x: 95, z: -70, zone: { minX: 80, maxX: 110, minZ: -108, maxZ: -64 }, how: "Run into the ball to dribble. Hold F to charge a kick and release to shoot." },
  { id: "basketball", name: "Basketball Court", x: 95, z: -38, zone: { minX: 86, maxX: 104, minZ: -52, maxZ: -36 }, how: "Walk over the ball to pick it up. Hold F and release in the green zone to shoot." },
  { id: "bowling", name: "Bowling Lane", x: 76, z: -18, zone: { minX: 72, maxX: 114, minZ: -22, maxZ: -14 }, how: "Take a ball from the rack, step up to the foul line facing the pins, then hold F and release to bowl." },
  { id: "parkour", name: "Sky Course", x: 73.5, z: 18, zone: { minX: 70, maxX: 114, minZ: 14, maxZ: 38 }, how: "Step on the start pad, then jump with Space across every platform to the flag." },
];

/** Static solids for the player. Heights let the player walk on top of low things. */
export function solids(): Collider[] {
  const list: Collider[] = [];
  for (const l of landmarks) list.push({ ...rect(l.x, l.z, l.width, l.depth), height: l.height });
  for (const t of towers) list.push({ minX: t.minX, maxX: t.maxX, minZ: t.minZ, maxZ: t.maxZ, height: t.height });
  // The reflecting pool is fenced by a low kerb the player cannot step over.
  list.push({ ...pool, height: 0.6 });
  // Bay: everything south of the shore except the pier.
  list.push({ minX: world.minX, maxX: -118, minZ: shoreZ, maxZ: world.maxZ });
  list.push({ minX: -44, maxX: 66, minZ: shoreZ, maxZ: world.maxZ });
  list.push({ minX: -118, maxX: -44, minZ: 93, maxZ: world.maxZ });
  list.push({ minX: 78, maxX: world.maxX, minZ: shoreZ, maxZ: world.maxZ });
  list.push({ minX: 66, maxX: 78, minZ: 101.8, maxZ: world.maxZ + 4 });
  list.push({ minX: 65.6, maxX: 66.2, minZ: shoreZ, maxZ: 102 }, { minX: 77.8, maxX: 78.4, minZ: shoreZ, maxZ: 102 });
  // Park pond.
  list.push({ ...rect(pond.x, pond.z, pond.rx * 1.7, pond.rz * 1.7), height: 0.6 });
  return list;
}

/** Sunset Beach: sand that runs down from the promenade into the bay. */
export const beach: Rect = { minX: -118, maxX: -44, minZ: shoreZ, maxZ: 100 };
/** How far into the water you can wade. */
export const beachWadeZ = 93;
export const beachHeight = (z: number) => 0.06 - Math.max(0, z - shoreZ - 0.6) * 0.045;
export const waterLevel = -0.35;
export const volley = { x: -62, z: 84.4, netLength: 8 };

/** Pier over the water at the end of the sports park promenade. */
export const pier: Rect = { minX: 66, maxX: 78, minZ: shoreZ - 2, maxZ: 102 };

export const isRoad = (x: number, z: number) => roads.some((road) => inside(road, x, z));
