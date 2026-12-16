import type { Boundary, Collider, Point } from "./exploration-motion";

export const townBounds: Boundary = { minX: -100, maxX: 100, minZ: -86, maxZ: 68 };
export const townDistricts = [
  { id: "plaza", name: "Central Innovation Plaza", label: "Innovation Plaza", color: "#c6a66b", x: 0, z: 22 },
  { id: "tech", name: "AI and Technology District", label: "Technology", color: "#6c9d86", x: -70, z: -12 },
  { id: "academic", name: "Research and Academic District", label: "Academic", color: "#8caeb2", x: -12, z: -64 },
  { id: "business", name: "Professional and Business District", label: "Business", color: "#ba8f79", x: 75, z: -17 },
  { id: "recreation", name: "Recreation and Lifestyle District", label: "Recreation", color: "#c79a71", x: 70, z: 45 },
  { id: "waterfront", name: "Waterfront and Nature District", label: "Waterfront", color: "#79a99d", x: -65, z: 43 },
  { id: "mountain", name: "Mountain and Exploration District", label: "Highlands", color: "#95a689", x: 77, z: -73 },
] as const;

export type TownDistrict = (typeof townDistricts)[number]["id"];
export type TownRoad = { id: string; kind: "street" | "walk" | "trail"; width: number; points: readonly Point[] };
const points = (coordinates: readonly (readonly [number, number])[]): Point[] => coordinates.map(([x, z]) => ({ x, z }));
const road = (id: string, kind: TownRoad["kind"], width: number, coordinates: Parameters<typeof points>[0]): TownRoad =>
  ({ id, kind, width, points: points(coordinates) });

export const townRoads = [
  road("technology-avenue", "street", 6.4, [[-91, -27], [-68, -27], [-44, -27], [-37, -25]]),
  road("workshop-lane", "street", 5.4, [[-91, 9], [-68, 9], [-49, 8], [-36, 8]]),
  road("west-collector", "street", 6.4, [[-68, -63], [-68, 30], [-64, 35], [-49, 37], [-36, 37]]),
  road("university-drive", "street", 6.7, [[-68, -54], [-33, -54], [29, -54], [41, -51]]),
  road("library-lane", "street", 5.2, [[-34, -29], [-34, -54]]),
  road("science-walk", "walk", 3.1, [[-19, -53], [-19, -38], [-12, -27]]),
  road("office-link", "street", 6.2, [[29, -54], [29, -39], [35, -31], [43, -27], [60, -27], [92, -28]]),
  road("east-collector", "street", 6.5, [[60, -46], [60, -22], [60, 30], [55, 35], [43, 37], [35, 37]]),
  road("market-street", "street", 5.7, [[37, -2], [60, -2], [91, -2]]),
  road("parkway", "street", 6.1, [[55, 34], [68, 33], [89, 33]]),
  road("south-link-west", "street", 6.0, [[-53, 37], [-36, 37]]),
  road("promenade", "walk", 2.9, [[-94, 34], [-75, 34], [-68, 34], [-60, 35], [-42, 36], [-35, 34]]),
  road("lakeside-walk", "walk", 3.1, [[-91, 55], [-85, 60], [-73, 61], [-52, 62], [-38, 60], [-31, 54], [-31, 40], [-35, 34]]),
  road("western-bridge", "walk", 4.1, [[-68, 34], [-68, 61]]),
  road("eastern-bridge", "walk", 4.1, [[-42, 35], [-42, 61]]),
  road("park-footpath", "walk", 2.7, [[37, 38], [44, 44], [43, 53], [47, 61], [62, 62], [81, 63], [91, 54], [91, 34]]),
  road("ridge-trail", "trail", 2.75, [[85, -29], [86, -45], [86, -56], [80, -59], [75, -63], [81, -73], [87, -78], [92, -75]]),
] as const;

export const lakeShape = { x: -60, z: 48, rx: 28.4, rz: 8.85 };
export const bridgeCrossings = [-68, -42] as const;
export const bicycleRacks = [{ x: 18, z: 40 }, { x: 65, z: 37.9 }, { x: -53, z: 32.3 }] as const;

export const shuttleRoute = {
  points: points([[27, 37], [43, 37], [55, 35], [60, 30], [60, -13], [60, -27], [43, -27], [35, -31],
    [29, -39], [29, -54], [-34, -54], [-65, -54], [-68, -50], [-68, -16], [-68, 29],
    [-65, 34], [-51, 37], [-35, 37]]),
  stops: [0, 3, 4, 9, 13, 15],
} as const;

export const shuttleStops = [
  { node: 0, id: "shuttle-plaza", district: "plaza", name: "Plaza shuttle stop", x: 27, z: 41.9 },
  { node: 3, id: "shuttle-park", district: "recreation", name: "Park shuttle stop", x: 64.5, z: 28.5 },
  { node: 4, id: "shuttle-business", district: "business", name: "Business shuttle stop", x: 64.7, z: -13 },
  { node: 9, id: "shuttle-university", district: "academic", name: "University shuttle stop", x: 23, z: -58.9 },
  { node: 13, id: "shuttle-technology", district: "tech", name: "Technology shuttle stop", x: -62.9, z: -16 },
  { node: 15, id: "shuttle-waterfront", district: "waterfront", name: "Waterfront shuttle stop", x: -65, z: 29.8 },
] as const satisfies readonly (Point & { node: number; id: string; district: TownDistrict; name: string })[];

export function districtAt({ x, z }: Point): TownDistrict {
  if (x >= 43 && z < -48) return "mountain";
  if (z < -34 && x > -46 && x < 43) return "academic";
  if (x >= 42 && z >= 13) return "recreation";
  if (x <= -32 && z >= 29) return "waterfront";
  if (x >= 43) return "business";
  if (x <= -43) return "tech";
  return "plaza";
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.max(0, Math.min((value - from) / (to - from), 1));
  return t * t * (3 - 2 * t);
};

export function lakeDistance(x: number, z: number) {
  const offset = x - lakeShape.x;
  return Math.hypot(offset / lakeShape.rx, (z - lakeShape.z - Math.sin(offset / 13) * 1.1) / lakeShape.rz);
}

export function townTerrainHeight(x: number, z: number) {
  const shoulder = smooth(40, 61, Math.abs(x)) * smooth(38, 67, Math.abs(z));
  const hills = shoulder * (0.52 + Math.sin(x / 12) * Math.cos(z / 11) * 0.47);
  const ridge = 10.8 * Math.pow(Math.max(0, 1 - Math.hypot((x - 86) / 39, (z + 79) / 30)), 1.36);
  const hollow = (1 - smooth(.84, 1.17, lakeDistance(x, z))) * 1.72;
  return hills + ridge - hollow;
}

function bridgeHeight(x: number, z: number) {
  if (z < 36 || z > 61 || !bridgeCrossings.some((center) => Math.abs(center - x) <= 2.1)) return -Infinity;
  return Math.sin(Math.PI * (z - 36) / 25) * 0.77 + 0.025;
}

export function townGroundHeight(x: number, z: number) {
  return Math.max(townTerrainHeight(x, z), bridgeHeight(x, z));
}

export function waterColliders(): Collider[] {
  const bands: Collider[] = [];
  for (let x = -87.5; x < -32; x += 1.1) {
    const center = x + .55;
    if (bridgeCrossings.some((bridge) => Math.abs(bridge - center) < 2.65)) continue;
    const amplitude = Math.sqrt(Math.max(0, .98 ** 2 - ((center - lakeShape.x) / lakeShape.rx) ** 2));
    const width = lakeShape.rz * amplitude;
    if (width < .2) continue;
    const z = lakeShape.z + Math.sin((center - lakeShape.x) / 13) * 1.1;
    bands.push({ minX: x, maxX: x + 1.1, minZ: z - width, maxZ: z + width, height: 1.5 });
  }
  for (const x of bridgeCrossings) {
    for (const side of [-2.24, 2.24]) {
      bands.push({ minX: x + side - .11, maxX: x + side + .11, minZ: 39, maxZ: 58, height: 1.76 });
    }
  }
  return bands;
}

export function distanceToRoad(x: number, z: number) {
  let best = Infinity;
  for (const route of townRoads) {
    for (let index = 1; index < route.points.length; index++) {
      const a = route.points[index - 1], b = route.points[index];
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx ** 2 + dz ** 2)));
      best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz) - route.width / 2);
    }
  }
  return best;
}
