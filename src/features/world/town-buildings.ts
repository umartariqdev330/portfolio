import type { TownDistrict } from "./town-map-data";

export type TownBuildingDistrict = Exclude<TownDistrict, "plaza">;

export type TownBuildingKind =
  | "laboratory" | "studio" | "works" | "headquarters" | "forum" | "utility" | "gallery"
  | "university" | "library" | "auditorium" | "museum" | "pavilion"
  | "arcade" | "terraces" | "rowhouse" | "cafe" | "restaurant" | "sports" | "greenhouse"
  | "boathouse" | "lodge" | "observatory" | "cabin" | "lookout";

export type TownBuilding = {
  id: string;
  district: TownBuildingDistrict;
  name: string;
  kind: TownBuildingKind;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  front?: "north" | "east" | "west";
  public?: true;
};

export const townBuildings = [
  { id: "generative-lab", district: "tech", name: "Generative AI Laboratory", kind: "laboratory", x: -83, z: -44, width: 16, depth: 13, height: 11 },
  { id: "voice-studio", district: "tech", name: "Voice AI Studio", kind: "studio", x: -84, z: -16, width: 12, depth: 9, height: 7.2 },
  { id: "robotics-center", district: "tech", name: "Robotics & Automation Center", kind: "works", x: -53, z: -43, width: 13, depth: 13, height: 8.4 },
  { id: "software-hq", district: "tech", name: "Software Engineering Headquarters", kind: "headquarters", x: -54, z: -14, width: 13, depth: 11, height: 13.5 },
  { id: "analytics-center", district: "tech", name: "Data Science & Analytics Center", kind: "forum", x: -50.5, z: -3.25, width: 9, depth: 7.8, height: 7.8 },
  { id: "cloud-center", district: "tech", name: "Cloud Computing Center", kind: "utility", x: -86, z: -1, width: 14, depth: 7, height: 6.4 },
  { id: "cybersecurity-gallery", district: "tech", name: "Cybersecurity Research Gallery", kind: "gallery", x: -83, z: 21, width: 12, depth: 8.5, height: 7.4, front: "north" },

  { id: "university", district: "academic", name: "University Court", kind: "university", x: -17, z: -72, width: 23, depth: 17, height: 13, public: true },
  { id: "library", district: "academic", name: "Central Library", kind: "library", x: 10, z: -68, width: 13, depth: 12, height: 9.2, public: true },
  { id: "academic-conference", district: "academic", name: "Academic Conference Hall", kind: "auditorium", x: -37, z: -69, width: 11, depth: 12, height: 8.6 },
  { id: "science-museum", district: "academic", name: "Scientific Exhibition Museum", kind: "museum", x: 31, z: -70, width: 15.6, depth: 12.5, height: 11 },
  { id: "study-court", district: "academic", name: "Reading Garden Pavilion", kind: "pavilion", x: -11, z: -42, width: 11, depth: 7, height: 4.6, public: true },

  { id: "business-incubator", district: "business", name: "Business Innovation Center", kind: "terraces", x: 74, z: -39, width: 14, depth: 11, height: 14.6 },
  { id: "coworking", district: "business", name: "Orchard Co-working", kind: "arcade", x: 49, z: -15, width: 10, depth: 10, height: 8.8, public: true },
  { id: "meeting-center", district: "business", name: "Civic Meeting Center", kind: "auditorium", x: 76.5, z: -15, width: 15.5, depth: 11, height: 9.3 },
  { id: "collaboration-hub", district: "business", name: "Collaboration Hub", kind: "forum", x: 92, z: -39, width: 8.7, depth: 11, height: 11.5 },
  { id: "crescent-houses", district: "business", name: "Crescent Row Houses", kind: "rowhouse", x: 76, z: 9, width: 16, depth: 8, height: 8.5 },

  { id: "cafe", district: "recreation", name: "Wild Fig Café", kind: "cafe", x: 76, z: 23, width: 14, depth: 9, height: 5.8, public: true },
  { id: "restaurant", district: "recreation", name: "Parkside Kitchen", kind: "restaurant", x: 47, z: 24, width: 9, depth: 8, height: 6.25 },
  { id: "photography-gallery", district: "recreation", name: "Frame House Gallery", kind: "gallery", x: 91, z: 24, width: 10, depth: 9.5, height: 7.8 },
  { id: "sports-pavilion", district: "recreation", name: "Sports Pavilion", kind: "sports", x: 39.8, z: 52.5, width: 4.8, depth: 11, height: 5.1, public: true },
  { id: "community-greenhouse", district: "recreation", name: "Community Greenhouse", kind: "greenhouse", x: 90, z: 12.8, width: 8, depth: 6.5, height: 5.2 },

  { id: "boathouse", district: "waterfront", name: "Willow Boathouse", kind: "boathouse", x: -80, z: 57.65, width: 12, depth: 5, height: 5.6, public: true },
  { id: "nature-lodge", district: "waterfront", name: "Reedbank Lodge", kind: "lodge", x: -24, z: 55.5, width: 8, depth: 8, height: 7 },
  { id: "lake-pavilion", district: "waterfront", name: "Lakeside Rain Pavilion", kind: "pavilion", x: -56, z: 59.1, width: 9, depth: 4.7, height: 4, public: true },

  { id: "observatory", district: "mountain", name: "Cedar Ridge Observatory", kind: "observatory", x: 88, z: -67.1, width: 8.2, depth: 7.5, height: 7.4, front: "west" },
  { id: "mountain-cabin", district: "mountain", name: "Juniper Trail Cabin", kind: "cabin", x: 92, z: -55.5, width: 6.4, depth: 6.8, height: 6.3, front: "west" },
  { id: "watchtower", district: "mountain", name: "Cedar Ridge Lookout", kind: "lookout", x: 95, z: -82.5, width: 5.4, depth: 5.7, height: 10, front: "west", public: true },
] as const satisfies readonly TownBuilding[];

export function townBuildingAngle(front: TownBuilding["front"]): number {
  if (front === "west") return -Math.PI / 2;
  if (front === "east") return Math.PI / 2;
  return front === "north" ? Math.PI : 0;
}

export function townBuildingFootprint({ x, z, front, width, depth }: TownBuilding) {
  const crosswise = front === "east" || front === "west";
  const halfWidth = (crosswise ? depth : width) / 2;
  const halfDepth = (crosswise ? width : depth) / 2;
  return { minX: x - halfWidth, maxX: x + halfWidth, minZ: z - halfDepth, maxZ: z + halfDepth };
}

export function townBuildingApproach({ x, z, front, depth, kind }: TownBuilding) {
  const distance = kind === "lookout" ? ridgeLookout.rampLimit + 0.34 : depth / 2 + 2;
  const heading = townBuildingAngle(front);
  return { x: x + Math.sin(heading) * distance, z: z + Math.cos(heading) * distance };
}

export const libraryMezzanine = {
  x: 10, z: -68, rise: 1.68, rampLeft: 2.1, rampRight: 4.65,
  rampStart: 5.32, landingFront: -2.15, landingBack: -5.2, landingLeft: -4.95,
} as const;

export const ridgeLookout = {
  x: 95, z: -82.5, rise: 2.58, deckFront: 2.62, deckBack: -2.42,
  halfDeck: 2.36, rampLimit: 5.65, rampHalfWidth: 0.94,
} as const;

function lookoutFloor(x: number, z: number, base: number, baseAt: (x: number, z: number) => number) {
  const { x: ridgeX, z: ridgeZ, rise, deckFront, deckBack, halfDeck, rampLimit, rampHalfWidth } = ridgeLookout;
  const front = ridgeX - x;
  const side = Math.abs(z - ridgeZ);
  if (side > halfDeck || front < deckBack || front > rampLimit) return base;
  const summit = baseAt(ridgeX, ridgeZ) + rise;
  if (front <= deckFront) return Math.max(base, summit);
  if (side > rampHalfWidth) return base;
  const progress = (rampLimit - front) / (rampLimit - deckFront);
  const foot = baseAt(ridgeX - rampLimit, ridgeZ);
  return Math.max(base, foot + (summit - foot) * progress);
}

export function townBuildingFloor(x: number, z: number, baseAt: (x: number, z: number) => number) {
  const localX = x - libraryMezzanine.x;
  const localZ = z - libraryMezzanine.z;
  const base = lookoutFloor(x, z, baseAt(x, z), baseAt);
  if (localZ < libraryMezzanine.landingBack || localZ > libraryMezzanine.rampStart) return base;
  if (localX > libraryMezzanine.rampRight) return base;

  const foundation = baseAt(libraryMezzanine.x, libraryMezzanine.z);
  if (localZ <= libraryMezzanine.landingFront && localX >= libraryMezzanine.landingLeft) {
    return Math.max(base, foundation + libraryMezzanine.rise);
  }
  if (localZ >= libraryMezzanine.landingFront && localX >= libraryMezzanine.rampLeft) {
    const progress = (libraryMezzanine.rampStart - localZ) / (libraryMezzanine.rampStart - libraryMezzanine.landingFront);
    return Math.max(base, foundation + libraryMezzanine.rise * progress);
  }
  return base;
}
