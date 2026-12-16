import {
  BoxGeometry, Color, CylinderGeometry, DynamicDrawUsage, Group, IcosahedronGeometry,
  InstancedMesh, Matrix4, MeshStandardMaterial, Object3D,
} from "three";
import { angleDelta, damp, type Collider, type Point } from "./exploration-motion";

export type TownShuttleRoute = { points: readonly Point[]; stops: readonly number[] };
type Ground = (x: number, z: number) => number;
type Detail = "low" | "medium" | "high";
type Palette = { coat: Color; trousers: Color; skin: Color; hair: Color; bag: Color };
const point = (x: number, z: number): Point => ({ x, z });
const walkingPlans = [
  [point(-13, 24.5), point(-4, 24.5), point(-4, 29), point(-13, 29)],
  [point(10, 27.8), point(15, 27.8), point(15, 34), point(10, 34)],
  [point(-79, -24.4), point(-52, -24.4)],
  [point(-67, -30.1), point(-47, -30.1)],
  [point(-40, -51), point(-18, -51), point(-11, -48)],
  [point(-7, -56.2), point(21, -56.2)],
  [point(63.6, -39), point(63.6, -8)],
  [point(56.9, -6), point(56.9, 11)],
  [point(47, 36.5), point(75, 36.5)],
  [point(55, 29), point(81, 29)],
  [point(-70, 34), point(-54, 34), point(-47, 37)],
  [point(-83, 34), point(-74, 35)],
  [point(51, -65), point(54, -59), point(61, -56)],
] as const;

const outfits = [
  ["#725d4f", "#343f4f", "#ae7552", "#342a29", "#c8a568"],
  ["#49675f", "#4b4541", "#d39b75", "#3a2c23", "#be794b"],
  ["#97825a", "#3c5052", "#855137", "#272728", "#416253"],
  ["#556981", "#263b48", "#c88a65", "#48322a", "#a8674b"],
  ["#885744", "#3c3b48", "#e2ad83", "#6c4a37", "#bda379"],
].map(([coat, trousers, skin, hair, bag]): Palette => ({
  coat: new Color(coat), trousers: new Color(trousers), skin: new Color(skin),
  hair: new Color(hair), bag: new Color(bag),
}));
const shoeColor = new Color("#293735");
const trimColor = new Color("#ddd1b1");
const walkingLimits = { low: 3, medium: 7, high: 11 };

function clearSegment(a: Point, b: Point, floor: Ground, barriers: readonly Collider[]) {
  const steps = Math.max(1, Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.55));
  let previous = floor(a.x, a.z);
  for (let step = 0; step <= steps; step++) {
    const t = step / steps;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    const y = floor(x, z);
    if (!Number.isFinite(y) || Math.abs(y - previous) > 0.29 || barriers.some((solid) =>
      (solid.height === undefined || y <= solid.height + 0.05) &&
      x > solid.minX - 0.4 && x < solid.maxX + 0.4 && z > solid.minZ - 0.4 && z < solid.maxZ + 0.4,
    )) return false;
    previous = y;
  }
  return true;
}

function prepareWalkers(floor: Ground, barriers: readonly Collider[]) {
  return walkingPlans.flatMap((plan, index) => {
    const valid: Point[] = [];
    for (let leg = 1; leg < plan.length; leg++) {
      if (!clearSegment(plan[leg - 1], plan[leg], floor, barriers)) {
        if (valid.length > 1) break;
        continue;
      }
      if (!valid.length) valid.push(plan[leg - 1]);
      valid.push(plan[leg]);
    }
    if (valid.length < 2) return [];
    if (!clearSegment(valid.at(-1)!, valid[0], floor, barriers)) valid.push(...valid.slice(1, -1).reverse());
    const speed = index === 8 || index === 9 ? 1.85 : 0.92 + (index % 4) * 0.11;
    const path = valid.map((a, leg) => {
      const b = valid[(leg + 1) % valid.length];
      const distance = Math.hypot(a.x - b.x, a.z - b.z);
      return { a, b, time: distance / speed + 0.85, length: distance };
    });
    const cycle = path.reduce((total, leg) => total + leg.time, 0);
    return [{ path, cycle, speed, elapsed: index * 9.6 % cycle, wardrobe: outfits[index % outfits.length], index }];
  });
}

function createPedestrians() {
  const group = new Group();
  group.name = "Town pedestrians";
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
  const limbs = new InstancedMesh(new CylinderGeometry(0.8, 1, 1, 7, 1), material, walkingLimits.high * 5);
  const spheres = new InstancedMesh(new IcosahedronGeometry(1, 1), material, walkingLimits.high * 5);
  const boxes = new InstancedMesh(new BoxGeometry(), material, walkingLimits.high * 4);
  const meshes = [limbs, spheres, boxes];
  const pose = new Object3D();
  const position = new Matrix4();
  const matrix = new Matrix4();
  const counts = new Map<InstancedMesh, number>(meshes.map((mesh) => [mesh, 0]));
  for (const mesh of meshes) {
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.setColorAt(0, trimColor);
    mesh.instanceColor?.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    group.add(mesh);
  }

  function part(
    mesh: InstancedMesh, color: Color, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, swing = 0,
  ) {
    const instance = counts.get(mesh) ?? 0;
    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    pose.rotation.set(swing, 0, 0);
    pose.updateMatrix();
    mesh.setMatrixAt(instance, matrix.multiplyMatrices(position, pose.matrix));
    mesh.setColorAt(instance, color);
    counts.set(mesh, instance + 1);
  }

  return {
    group,
    reset() { for (const mesh of meshes) counts.set(mesh, 0); },
    person(x: number, y: number, z: number, yaw: number, elapsed: number, stride: boolean, outfit: Palette, index: number) {
      const motion = stride ? Math.sin(elapsed * (index === 8 || index === 9 ? 8.8 : 6.6)) : 0;
      const lift = Math.abs(motion) * 0.056;
      const height = 0.92 + (index % 5) * 0.034;
      position.makeRotationY(yaw).scale(pose.scale.setScalar(height)).setPosition(x, y, z);
      part(boxes, outfit.trousers, 0, 0.79 + lift, 0, 0.38, 0.26, 0.25);
      part(limbs, outfit.coat, 0, 1.075 + lift, 0, 0.225, 0.48, 0.145);
      part(spheres, outfit.coat, 0, 1.272 + lift, 0, 0.23, 0.115, 0.13);
      part(spheres, outfit.skin, 0, 1.51 + lift, 0, 0.127, 0.154, 0.13);
      part(spheres, outfit.hair, 0, 1.586 + lift, -0.023, 0.134, 0.108, 0.123);
      if (index % 4 !== 2) part(boxes, outfit.bag, 0, 1.12 + lift, -0.15, 0.29, 0.31, 0.14, 0.08);
      for (const side of [-1, 1]) {
        const swing = motion * side * 0.56;
        part(limbs, outfit.trousers, side * 0.1, 0.52 + lift, swing * 0.17, 0.085, 0.52, 0.086, swing);
        part(limbs, outfit.trousers, side * 0.1, 0.239 + lift, swing * 0.29, 0.066, 0.39, 0.072, swing * 0.46);
        part(boxes, shoeColor, side * 0.1, 0.058 + lift, 0.053 + swing * 0.39, 0.15, 0.11, 0.27);
        part(limbs, outfit.coat, side * 0.232, 1.068 + lift, -swing * 0.14, 0.07, 0.35, 0.075, -swing);
        part(spheres, outfit.skin, side * 0.234, 0.874 + lift, -swing * 0.25, 0.065, 0.079, 0.066);
      }
    },
    finish() {
      for (const mesh of meshes) {
        mesh.count = counts.get(mesh) ?? 0;
        mesh.instanceMatrix.needsUpdate = mesh.count > 0;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = mesh.count > 0;
      }
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
    },
  };
}

function createShuttle(floor: Ground, route?: TownShuttleRoute) {
  const group = new Group();
  group.name = "Engineering Campus shuttle";
  const at = { x: 0, y: 0, z: 0, heading: 0, stop: null as number | null };
  const points = route?.points ?? [];
  const stops = new Set(route?.stops);
  const path = points.map((from, index) => {
    const to = points[(index + 1) % points.length];
    return { from, to, length: Math.hypot(to.x - from.x, to.z - from.z), heading: Math.atan2(to.x - from.x, from.z - to.z) };
  });
  const materials = {
    shell: new MeshStandardMaterial({ color: "#4e7665", roughness: 0.65 }),
    trim: new MeshStandardMaterial({ color: "#e7d4a6", roughness: 0.64 }),
    glass: new MeshStandardMaterial({ color: "#718f91", roughness: 0.46, metalness: 0.16 }),
    rubber: new MeshStandardMaterial({ color: "#303831", roughness: 0.88 }),
    headlamp: new MeshStandardMaterial({ color: "#f1ddb1", emissive: "#ffc26a", emissiveIntensity: 0.08 }),
    tail: new MeshStandardMaterial({ color: "#a44c40", emissive: "#ed5b39", emissiveIntensity: 0.15 }),
  };
  const cube = new BoxGeometry();
  const tireGeometry = new CylinderGeometry(0.35, 0.35, 0.26, 12).rotateZ(Math.PI / 2);
  const hubGeometry = new CylinderGeometry(0.19, 0.19, 0.282, 10).rotateZ(Math.PI / 2);
  const tires = new InstancedMesh(tireGeometry, materials.rubber, 4);
  const hubs = new InstancedMesh(hubGeometry, materials.trim, 4);
  group.add(tires, hubs);
  const parts = new Map<MeshStandardMaterial, Matrix4[]>();
  const pose = new Object3D();
  const mount = new Matrix4();
  function box(material: MeshStandardMaterial, x: number, y: number, z: number, w: number, h: number, d: number) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    const batch = parts.get(material) ?? [];
    batch.push(pose.matrix.clone());
    parts.set(material, batch);
  }
  box(materials.shell, 0, 0.97, 0, 2.18, 1.09, 4.99);
  box(materials.shell, 0, 1.85, -0.07, 2.12, 0.88, 4.72);
  box(materials.trim, 0, 2.34, -0.13, 2.19, 0.19, 4.69);
  box(materials.trim, 0, 2.49, -0.84, 1.28, 0.18, 1.76);
  box(materials.trim, 0, 1.25, 0, 2.21, 0.09, 4.96);
  box(materials.rubber, 0, 0.58, 2.52, 2.23, 0.2, 0.17);
  box(materials.rubber, 0, 0.58, -2.52, 2.23, 0.2, 0.16);
  box(materials.glass, 0, 1.88, 2.305, 1.84, 0.63, 0.068);
  box(materials.glass, 0, 1.88, -2.446, 1.64, 0.58, 0.068);
  box(materials.trim, 0, 2.17, 2.35, 0.74, 0.12, 0.07);
  let wheel = 0;
  for (const side of [-1, 1]) {
    for (const z of [-1.63, -0.65, 0.34, 1.42])
      box(materials.glass, side * 1.065, 1.84, z, 0.06, 0.58, 0.79);
    for (const z of [-1.47, 1.54]) {
      mount.makeTranslation(side * 1.08, 0.37, z);
      tires.setMatrixAt(wheel, mount);
      hubs.setMatrixAt(wheel, mount);
      wheel++;
    }
    box(materials.headlamp, side * 0.78, 0.93, 2.509, 0.28, 0.163, 0.06);
    box(materials.tail, side * 0.8, 0.98, -2.511, 0.2, 0.2, 0.056);
    box(materials.rubber, side * 1.19, 1.75, 1.82, 0.249, 0.12, 0.13);
  }
  const batches = [...parts.entries()].map(([material, matrices]) => {
    const mesh = new InstancedMesh(cube, material, matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    group.add(mesh);
    return mesh;
  });

  let leg = 0;
  let progress = 0;
  let hold = stops.has(0) ? 5.5 : 0;
  at.heading = path[0]?.heading ?? 0;
  group.visible = path.length > 1;

  function move(seconds: number, darkness: number) {
    if (path.length < 2) return;
    let remaining = seconds;
    const speed = 7.1;
    for (let index = 0; index < path.length && remaining > 0.00001; index++) {
      if (hold > 0) {
        const spent = Math.min(remaining, hold);
        hold -= spent;
        remaining -= spent;
        if (remaining < 0.00001) break;
      }
      const segment = path[leg];
      const available = Math.max(0, (segment.length - progress) / speed);
      const used = Math.min(available, remaining);
      progress += used * speed;
      remaining -= used;
      if (used >= available) {
        leg = (leg + 1) % path.length;
        progress = 0;
        if (stops.has(leg)) hold = 5.5;
      }
    }
    const segment = path[leg];
    const portion = segment.length > 0 ? progress / segment.length : 0;
    at.x = segment.from.x + (segment.to.x - segment.from.x) * portion;
    at.z = segment.from.z + (segment.to.z - segment.from.z) * portion;
    at.y = floor(at.x, at.z) + 0.49;
    at.stop = hold > 0 ? leg : null;
    at.heading += damp(0, angleDelta(at.heading, segment.heading), hold > 0 ? 2.3 : 5, seconds);
    group.position.set(at.x, at.y - 0.49, at.z);
    group.rotation.y = Math.PI - at.heading;
    materials.headlamp.emissiveIntensity = 0.08 + darkness * 1.35;
    materials.tail.emissiveIntensity = 0.15 + darkness * 0.65;
  }

  move(0, 0);
  return {
    group, at, move,
    dispose() {
      batches.forEach((mesh) => mesh.dispose());
      tires.dispose();
      hubs.dispose();
      tireGeometry.dispose();
      hubGeometry.dispose();
      cube.dispose();
      Object.values(materials).forEach((material) => material.dispose());
    },
  };
}

export function createTownLife(floor: Ground, route?: TownShuttleRoute, barriers: readonly Collider[] = []) {
  const group = new Group();
  group.name = "Town journeys";
  const walkers = prepareWalkers(floor, barriers);
  const pedestrians = createPedestrians();
  const shuttle = createShuttle(floor, route);
  group.add(pedestrians.group, shuttle.group);

  return {
    group,
    shuttle: shuttle.at,
    update(seconds: number, actor: Point, detail: Detail, darkness: number, reduced: boolean) {
      shuttle.move(seconds, darkness);
      pedestrians.reset();
      let visible = 0;
      for (const walker of walkers) {
        let timeInLeg = walker.elapsed;
        const leg = walker.path.find((segment) => {
          if (timeInLeg < segment.time) return true;
          timeInLeg -= segment.time;
          return false;
        }) ?? walker.path[0];
        const portion = Math.min(1, timeInLeg * walker.speed / leg.length);
        const x = leg.a.x + (leg.b.x - leg.a.x) * portion;
        const z = leg.a.z + (leg.b.z - leg.a.z) * portion;
        const playerDistance = (x - actor.x) ** 2 + (z - actor.z) ** 2;
        const shuttleDistance = (x - shuttle.at.x) ** 2 + (z - shuttle.at.z) ** 2;
        const active = !reduced && playerDistance > 1.8 && (shuttleDistance > 10.5 || !shuttle.group.visible);
        if (active) walker.elapsed = (walker.elapsed + seconds) % walker.cycle;
        if (visible >= walkingLimits[detail] || playerDistance > (detail === "low" ? 35 : 62) ** 2 ||
          (darkness > 0.82 && walker.index % 3 === 2)) continue;
        const facing = Math.atan2(leg.b.x - leg.a.x, leg.b.z - leg.a.z);
        pedestrians.person(x, floor(x, z), z, facing, walker.elapsed, active && portion < 1, walker.wardrobe, walker.index);
        visible++;
      }
      pedestrians.finish();
    },
    dispose() {
      pedestrians.dispose();
      shuttle.dispose();
    },
  };
}
