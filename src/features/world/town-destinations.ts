import { campusWorldScale, locations, type LocationId } from "./locations";
import { townBuildingApproach, townBuildings } from "./town-buildings";
import { bicycleRacks, shuttleStops, townDistricts, type TownDistrict } from "./town-map-data";
import { townStops, type ActivityId } from "./town-stops";
import type { Point } from "./exploration-motion";

type ShuttleId = (typeof shuttleStops)[number]["id"];
type BicycleId = "bicycle-0" | "bicycle-1" | "bicycle-2";
type VisitId = `landmark-${(typeof townBuildings)[number]["id"]}` | `district-${TownDistrict}`;
export type TownDestinationId = ActivityId | ShuttleId | BicycleId | VisitId;
export type WorldDestinationId = TownDestinationId | LocationId;
export type TownDestination = Point & {
  id: TownDestinationId;
  name: string;
  district: TownDistrict;
  kind: "landmark" | "district" | "activity" | "shuttle" | "bicycle";
  description: string;
};

export const professionalDistrict: Record<LocationId, TownDistrict> = {
  about: "plaza", projects: "tech", skills: "tech", research: "academic", learning: "academic",
  experience: "business", contact: "business",
};

const districtArrival: Record<TownDistrict, Point> = {
  plaza: { x: 3.9, z: 28 }, tech: { x: -72, z: -25 }, academic: { x: -15, z: -49 },
  business: { x: 56, z: -22 }, recreation: { x: 69, z: 36 }, waterfront: { x: -57, z: 34 },
  mountain: { x: 83, z: -59 },
};
const activityApproach: Partial<Record<ActivityId, Point>> = { cafe: { x: 74.85, z: 23.7 }, park: { x: 48, z: 43.7 } };
const cycleStops = [
  { id: "bicycle-0", name: "Plaza bicycle share", district: "plaza", ...bicycleRacks[0] },
  { id: "bicycle-1", name: "Park bicycle share", district: "recreation", ...bicycleRacks[1] },
  { id: "bicycle-2", name: "Waterfront bicycle share", district: "waterfront", ...bicycleRacks[2] },
] as const;

export const townDestinations: readonly TownDestination[] = [
  ...townDistricts.map(({ id, name }): TownDestination => ({ ...districtArrival[id], id: `district-${id}`,
    name, district: id, kind: "district", description: "District arrival point" })),
  ...townStops.map(({ id, name, x, z, district, description }): TownDestination => (
    { ...(activityApproach[id] ?? { x, z }), id, name, district, kind: "activity", description }
  )),
  ...shuttleStops.map(({ x, z, id, name, district }): TownDestination => ({ x, z, id, name, district,
    kind: "shuttle", description: "Board the public shuttle when it arrives." })),
  ...cycleStops.map((stop): TownDestination => ({ ...stop, kind: "bicycle", description: "Pick up and ride a town bicycle." })),
  ...townBuildings.filter((building) => "public" in building && building.id !== "cafe").map((building): TownDestination => (
    { ...townBuildingApproach(building), id: `landmark-${building.id}`, name: building.name,
      district: building.district, kind: "landmark", description: "Public architectural site" }
  )),
];

export const getTownDestination = (id: WorldDestinationId | null) => townDestinations.find((destination) => destination.id === id);

const districtHeading: Record<TownDistrict, number> = {
  plaza: 0, tech: -.4, academic: -.16, business: .24, recreation: 2.63, waterfront: Math.PI, mountain: .28,
};

export function townArrivalHeading(id: WorldDestinationId, point: Point) {
  const destination = getTownDestination(id);
  if (destination?.kind === "district") return districtHeading[destination.district];
  if (destination?.kind === "landmark") {
    const building = townBuildings.find((entry) => `landmark-${entry.id}` === id);
    if (building) return Math.atan2(building.x - point.x, point.z - building.z);
  }
  if (id === "fishing") return Math.PI;
  if (id === "telescope") return -Math.PI / 2;
  return 0;
}

export const professionalDestinations = locations.map(({ id, name, color, location: [x, z], description }) => ({
  id, name, color, x: x * campusWorldScale, z: z * campusWorldScale, kind: "portfolio" as const,
  district: professionalDistrict[id], description,
}));
