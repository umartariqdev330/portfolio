import {
  BoxGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from "three";
import { personal } from "@/data/personal";
import { createBuilding } from "./buildings";
import { createCampusEnvironment, type SceneryCollider } from "./environment";
import { campusSign, createCampusSign, drawCampusMonogram } from "./exploration-brand";
import { createCampusStreetscape } from "./exploration-streetscape";
import { campusWorldScale, locations, type LocationId } from "./locations";
import { createTownTerrain } from "./town-terrain";
import { townBounds, townGroundHeight } from "./town-map-data";
import { createTownArchitecture } from "./town-architecture";
import { townBuildingFloor } from "./town-buildings";

const CAMPUS_SCALE = campusWorldScale;

export type OutdoorLighting = "day" | "evening" | "night";
type Point = { x: number; z: number };

type EntrancePlan = {
  x: number;
  front: number;
  approach: number;
  threshold: number;
  steps: readonly [front: number, width: number, base: number];
  footprint: readonly [minX: number, maxX: number, back: number, front: number];
  doorWidth: number;
  facadeSign: string;
};

const entrancePlans: Record<LocationId, EntrancePlan> = {
  about: {
    x: 0,
    front: 1.22,
    approach: 1.82,
    threshold: 0.2,
    steps: [1.41, 0.96, 0],
    footprint: [-1.44, 1.44, -1.57, 1.27],
    doorWidth: 2.0,
    facadeSign: "Welcome Pavilion",
  },
  projects: {
    x: -0.25,
    front: 0.99,
    approach: 1.59,
    threshold: 0.235,
    steps: [1.31, 0.95, 0],
    footprint: [-1.66, 1.67, -1.11, 0.99],
    doorWidth: 1.94,
    facadeSign: "AI Innovation Center",
  },
  research: {
    x: -0.46,
    front: 0.99,
    approach: 1.63,
    threshold: 0.16,
    steps: [1.19, 0.63, 0],
    footprint: [-1.49, 1.47, -1.09, 0.93],
    doorWidth: 1.64,
    facadeSign: "Research Lab",
  },
  experience: {
    x: -0.15,
    front: 1.0,
    approach: 1.65,
    threshold: 0.18,
    steps: [1.26, 0.7, 0],
    footprint: [-1.34, 1.33, -1.06, 1.0],
    doorWidth: 2.13,
    facadeSign: "Professional Office",
  },
  learning: {
    x: 0,
    front: 0.68,
    approach: 1.63,
    threshold: 0.32,
    steps: [1.28, 1.37, 0.09],
    footprint: [-1.63, 1.63, -1.23, 0.81],
    doorWidth: 1.87,
    facadeSign: "Learning Center",
  },
  skills: {
    x: 0,
    front: 1.02,
    approach: 1.44,
    threshold: 0.185,
    steps: [1.13, 0.79, 0],
    footprint: [-1.66, 1.66, -1.08, 0.99],
    doorWidth: 2.02,
    facadeSign: "Technology Workshop",
  },
  contact: {
    x: 0.004,
    front: 0.695,
    approach: 1.24,
    threshold: 0.16,
    steps: [0.89, 0.48, 0],
    footprint: [-0.99, 0.99, -0.77, 0.73],
    doorWidth: 1.43,
    facadeSign: "Communication Tower",
  },
};

function locationEntrances() {
  return Object.fromEntries(
    locations.map(({ id, location: [x, z] }) => {
      const plan = entrancePlans[id];
      return [
        id,
        {
          x: (x + plan.x) * CAMPUS_SCALE,
          z: (z + plan.front) * CAMPUS_SCALE,
          approachX: (x + plan.x) * CAMPUS_SCALE,
          approachZ: (z + plan.approach) * CAMPUS_SCALE,
        },
      ];
    }),
  ) as Record<LocationId, Point & { approachX: number; approachZ: number }>;
}

export const outdoorEntrances = locationEntrances();

const colors = {
  forest: "#1f3b37",
  framing: "#4c5761",
  glazing: "#7ea7c1",
  patina: "#b7c6be",
  backdrop: "#1d2930",
  pale: "#e8e3d9",
  stone: "#beb7ac",
  cedar: "#936348",
};

function signTexture(title: string, detail?: string) {
  return createCampusSign(768, detail ? 272 : 124, (context) => {
    context.textBaseline = "middle";
    if (detail) {
      drawCampusMonogram(context, 44, 85, 105);
      context.fillStyle = campusSign.border;
      context.fillRect(176, 52, 2, 170);
      context.fillStyle = campusSign.parchment;
      context.font = "600 33px system-ui";
      context.fillText(title.toUpperCase(), 204, 74, 523);
      context.fillStyle = campusSign.brass;
      context.font = "49px Georgia";
      context.fillText("Engineering Campus", 200, 135, 520);
      context.fillStyle = campusSign.sage;
      context.font = "26px system-ui";
      context.fillText(detail, 204, 200, 523);
    } else {
      drawCampusMonogram(context, 37, 40, 46);
      context.fillStyle = campusSign.border;
      context.fillRect(105, 39, 2, 46);
      context.fillStyle = campusSign.parchment;
      context.textAlign = "center";
      context.font = "600 51px system-ui";
      context.fillText(title, 427, 64, 597);
    }
  });
}

export function createExplorationOutdoors() {
  const group = new Group();
  group.name = "Walkable engineering campus";
  const gardens = createCampusEnvironment({ walkable: true });
  gardens.group.scale.setScalar(CAMPUS_SCALE);
  const streets = createCampusStreetscape();
  const terrain = createTownTerrain();
  const architecture = createTownArchitecture(townGroundHeight);
  group.add(gardens.group, streets.group, terrain.group, architecture.group);

  const colliders = gardens.colliders.map(({ minX, maxX, minZ, maxZ, height }) => ({
    minX: minX * CAMPUS_SCALE,
    maxX: maxX * CAMPUS_SCALE,
    minZ: minZ * CAMPUS_SCALE,
    maxZ: maxZ * CAMPUS_SCALE,
    height: (height ?? 0) * CAMPUS_SCALE,
  }));
  const bounds = townBounds;
  const spawn = { x: 3.9, z: 28 };
  const entrances = {} as Record<
    LocationId,
    (typeof outdoorEntrances)[LocationId] & { door: Group }
  >;
  const windows: MeshStandardMaterial[] = [];
  const obstacle = (obstacle: SceneryCollider) =>
    colliders.push({ ...obstacle, height: obstacle.height ?? 0 });
  for (const collider of streets.colliders) obstacle(collider);
  for (const collider of [...terrain.colliders, ...architecture.colliders]) obstacle(collider);

  const cube = new BoxGeometry(1, 1, 1);
  const paint = Object.fromEntries(
    Object.entries(colors).map(([key, color]) => [
      key,
      new MeshStandardMaterial({ color, roughness: 0.77 }),
    ]),
  ) as Record<keyof typeof colors, MeshStandardMaterial>;
  const lamps = new MeshStandardMaterial({
    color: "#eac884",
    emissive: "#ffd09b",
    emissiveIntensity: 0.1,
    roughness: 0.53,
  });
  const glass = new MeshStandardMaterial({
    color: "#5b877d",
    roughness: 0.28,
    metalness: 0.12,
    transparent: true,
    opacity: 0.92,
  });
  const staticTrim = new Map<string, Mesh<BoxGeometry, MeshStandardMaterial>[]>();
  const animatedGroups = new WeakSet<Group>();

  function box(
    host: Group,
    material: MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    shadow = true,
  ) {
    const mesh = new Mesh(cube, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    host.add(mesh);
    if (!animatedGroups.has(host)) {
      const key = `${material.uuid}/${shadow}`;
      const batch = staticTrim.get(key) ?? [];
      batch.push(mesh);
      staticTrim.set(key, batch);
    }
    return mesh;
  }

  function sign(
    host: Group,
    title: string,
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
    detail?: string,
  ) {
    box(host, paint.cedar, x, y, z - 0.051, width + 0.11, height + 0.11, 0.1);
    const surface = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ map: signTexture(title, detail), toneMapped: false }),
    );
    surface.position.set(x, y, z + 0.006);
    host.add(surface);
  }

  const lightingFixtures: [number, number, number][] = gardens.lamps.map(([x, z]) => [
    x * CAMPUS_SCALE,
    0.698 * CAMPUS_SCALE,
    z * CAMPUS_SCALE,
  ]);
  const stepPlans = locations.map(({ id, location: [x, z] }) => ({
    x,
    z,
    plan: entrancePlans[id],
  }));

  for (const {
    id,
    color,
    location: [x, z],
    height,
  } of locations) {
    const building = createBuilding(id);
    building.position.set(x * CAMPUS_SCALE, 0, z * CAMPUS_SCALE);
    building.scale.setScalar(CAMPUS_SCALE);
    building.traverse((child) => {
      if (
        child instanceof Mesh &&
        child.userData.campusWindows &&
        child.material instanceof MeshStandardMaterial
      ) {
        windows.push(child.material);
      }
    });
    group.add(building);

    const plan = entrancePlans[id];
    const [minX, maxX, back, front] = plan.footprint;
    if (id === "about") {
      // The pavilion's rounded base leaves the approach to the pond bridge open.
      const radius = 1.45;
      const bands = 18;
      for (let band = 0; band < bands; band++) {
        const start = -radius + (band * radius * 2) / bands;
        const end = start + (radius * 2) / bands;
        const widest = Math.min(Math.abs(start), Math.abs(end));
        const halfWidth = Math.sqrt(radius ** 2 - widest ** 2) * CAMPUS_SCALE;
        obstacle({
          minX: x * CAMPUS_SCALE - halfWidth,
          maxX: x * CAMPUS_SCALE + halfWidth,
          minZ: (z - 0.12 + start) * CAMPUS_SCALE,
          maxZ: (z - 0.12 + end) * CAMPUS_SCALE,
          height: height * CAMPUS_SCALE,
        });
      }
    } else {
      obstacle({
        minX: (x + minX) * CAMPUS_SCALE,
        maxX: (x + maxX) * CAMPUS_SCALE,
        minZ: (z + back) * CAMPUS_SCALE,
        maxZ: (z + front) * CAMPUS_SCALE,
        height: height * CAMPUS_SCALE,
      });
    }

    const entry = outdoorEntrances[id];
    const doorway = new Group();
    doorway.position.set(entry.x, plan.threshold * CAMPUS_SCALE, entry.z);
    const half = plan.doorWidth * 0.5;
    const doorHeight = 2.38;
    const frameWidth = 0.13;
    const reveal = id === "about" ? paint.framing : paint.backdrop;
    const threshold = 0.065;
    if (id !== "about")
      box(doorway, reveal, 0, doorHeight / 2, -0.062, plan.doorWidth + 0.14, doorHeight, 0.1);
    box(
      doorway,
      paint.forest,
      -half - frameWidth / 2,
      doorHeight / 2,
      0,
      frameWidth,
      doorHeight + 0.15,
      0.14,
    );
    box(
      doorway,
      paint.forest,
      half + frameWidth / 2,
      doorHeight / 2,
      0,
      frameWidth,
      doorHeight + 0.15,
      0.14,
    );
    box(
      doorway,
      paint.forest,
      0,
      doorHeight + 0.065,
      0,
      plan.doorWidth + frameWidth * 2,
      0.19,
      0.15,
    );
    box(doorway, paint.stone, 0, threshold / 2, 0.19, plan.doorWidth + 0.27, threshold, 0.38);

    const plaqueWidth = Math.max(2.28, plan.doorWidth + 0.45);
    sign(doorway, plan.facadeSign, plaqueWidth, 0.4, 0, 2.79, 0.18);
    const accent = new MeshStandardMaterial({ color, roughness: 0.8 });
    box(doorway, accent, 0, 2.52, 0.11, plan.doorWidth + frameWidth * 2, 0.045, 0.042, false);
    lightingFixtures.push([entry.x - half - 0.24, doorway.position.y + 2.17, entry.z + 0.14]);
    lightingFixtures.push([entry.x + half + 0.24, doorway.position.y + 2.17, entry.z + 0.14]);

    const door = new Group();
    door.name = `${id} entrance door`;
    door.position.set(-half, threshold, 0.09);
    animatedGroups.add(door);
    box(door, paint.forest, half, 1.13, 0, plan.doorWidth - 0.055, 2.26, 0.118);
    box(door, glass, half, 1.46, 0.069, plan.doorWidth - 0.26, 1.42, 0.031, false);
    box(door, paint.glazing, half, 0.52, 0.065, plan.doorWidth - 0.28, 0.35, 0.037);
    box(door, paint.framing, half, 1.49, 0.1, 0.035, 1.4, 0.034, false);
    box(door, paint.patina, plan.doorWidth - 0.19, 1.07, 0.115, 0.063, 0.32, 0.099, false);
    doorway.add(door);
    group.add(doorway);
    entrances[id] = { ...entry, door };
  }

  const fixture = new InstancedMesh(cube, lamps, lightingFixtures.length);
  const transform = new Object3D();
  lightingFixtures.forEach(([x, y, z], index) => {
    transform.position.set(x, y, z);
    const exterior = index < gardens.lamps.length;
    transform.scale.set(exterior ? 0.28 : 0.095, exterior ? 0.33 : 0.35, exterior ? 0.28 : 0.125);
    transform.rotation.y = exterior ? Math.PI / 4 : 0;
    transform.updateMatrix();
    fixture.setMatrixAt(index, transform.matrix);
  });
  group.add(fixture);

  const entrySign = new Group();
  const signX = -2.45;
  const signZ = 22.65;
  entrySign.position.set(signX, 0, signZ);
  box(entrySign, paint.stone, 0, 0.19, 0, 5.52, 0.38, 0.74);
  box(entrySign, paint.stone, 0, 0.44, 0.04, 5.22, 0.16, 0.59);
  box(entrySign, paint.cedar, -2.26, 1.4, -0.035, 0.22, 2.07, 0.23);
  box(entrySign, paint.cedar, 2.26, 1.4, -0.035, 0.22, 2.07, 0.23);
  sign(
    entrySign,
    personal.name,
    4.65,
    1.65,
    0,
    1.58,
    0.095,
    `${personal.role} · ${personal.location}`,
  );
  group.add(entrySign);
  obstacle({
    minX: signX - 2.76,
    maxX: signX + 2.76,
    minZ: signZ - 0.38,
    maxZ: signZ + 0.38,
    height: 2.48,
  });

  const poleX = -5.52;
  const poleZ = 22.6;
  box(group, paint.forest, poleX, 2.31, poleZ, 0.088, 4.53, 0.088);
  box(group, paint.pale, poleX, 4.62, poleZ, 0.13, 0.19, 0.13);
  obstacle({
    minX: poleX - 0.075,
    maxX: poleX + 0.075,
    minZ: poleZ - 0.075,
    maxZ: poleZ + 0.075,
    height: 4.72,
  });
  const cloth = new PlaneGeometry(1.57, 0.62, 12, 4);
  const flag = new Mesh(
    cloth,
    new MeshStandardMaterial({ color: "#8f552f", side: DoubleSide, roughness: 1 }),
  );
  flag.position.set(poleX + 0.79, 4.12, poleZ);
  group.add(flag);

  group.updateMatrixWorld(true);
  for (const meshes of staticTrim.values()) {
    if (meshes.length < 2) continue;
    const batch = new InstancedMesh(cube, meshes[0].material, meshes.length);
    batch.castShadow = meshes[0].castShadow;
    batch.receiveShadow = true;
    meshes.forEach((mesh, index) => {
      batch.setMatrixAt(index, mesh.matrixWorld);
      mesh.removeFromParent();
    });
    group.add(batch);
  }

  function groundHeight(x: number, z: number) {
    const baseHeight = townBuildingFloor(x, z, townGroundHeight);
    if (Math.abs(x) > 37 || z < -31 || z > 44) return baseHeight;
    const localX = x / CAMPUS_SCALE;
    const localZ = z / CAMPUS_SCALE;
    let y = 0;
    for (const walk of gardens.walkways) {
      if (
        Math.abs(localX - walk.x) <= walk.width / 2 &&
        Math.abs(localZ - walk.z) <= walk.depth / 2
      ) {
        y = Math.max(y, walk.y);
      }
    }
    if (Math.abs(localX - 0.78) <= 0.32 && localZ >= -1.24 && localZ <= 1.0) {
      if (localZ < -0.945) y = Math.max(y, (0.132 * (localZ + 1.24)) / 0.295);
      else if (localZ > 0.704) y = Math.max(y, (0.132 * (1.0 - localZ)) / 0.296);
      else y = Math.max(y, 0.132 + Math.sin(((localZ + 0.945) / 1.649) * Math.PI) * 0.12);
    }
    for (const { x: buildingX, z: buildingZ, plan } of stepPlans) {
      const [stepFront, width, base] = plan.steps;
      if (Math.abs(localX - buildingX - plan.x) > width / 2) continue;
      const stepZ = localZ - buildingZ;
      if (stepZ <= stepFront + 0.065 && stepZ >= stepFront - 0.243) {
        const index = Math.min(2, Math.floor((stepFront + 0.052 - stepZ) / 0.09));
        y = Math.max(y, base + (index + 1) * 0.06 + 0.0105);
      }
    }
    return Math.max(baseHeight, y * CAMPUS_SCALE, streets.groundHeight(x, z));
  }

  function animate(elapsed: number) {
    gardens.animate(elapsed);
    const positions = cloth.attributes.position;
    for (let index = 0; index < positions.count; index++) {
      const progress = (positions.getX(index) + 0.785) / 1.57;
      const flutter = Math.sin(progress * 7 - elapsed * 3.1) * progress * 0.17;
      positions.setZ(index, flutter);
    }
    positions.needsUpdate = true;
    cloth.computeVertexNormals();
  }

  function setLight(level: OutdoorLighting) {
    const glow = level === "night" ? 1.2 : level === "evening" ? 0.74 : 0.08;
    lamps.emissiveIntensity = glow;
    for (const material of windows) {
      material.emissive.set("#ffc287");
      material.emissiveIntensity = glow * 0.45;
    }
  }

  function updateTown(x: number, z: number, detail: number, elapsed: number, darkness: number, reduced: boolean) {
    architecture.update(x, z, detail);
    architecture.setNight(darkness);
    terrain.animate(elapsed, darkness, { x, z }, reduced);
  }

  const cameraColliders = [...terrain.cameraColliders, ...architecture.cameraColliders];
  return { group, colliders, cameraColliders, bounds, entrances, spawn, groundHeight, animate, setLight, updateTown };
}
