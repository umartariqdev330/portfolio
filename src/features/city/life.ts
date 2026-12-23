import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createAvatar } from "@/features/world/exploration-avatar";
import type { Collider, Point } from "@/features/world/exploration-motion";
import { seeded } from "./textures";
import type { Signals } from "./signals";
import { beach, beachHeight, inside, shoreZ } from "./layout";

/** Ground under a walker: sand slopes on the beach, everywhere else is paved. */
const groundAt = (x: number, z: number) => (inside(beach, x, z) && z >= shoreZ ? beachHeight(z) : 0.06);
export type SeatSpot = { x: number; z: number; y: number; heading: number; taken?: boolean };

type PathSample = { x: number; z: number; heading: number; distance: number };

/** A closed polyline with rounded corners, sampled every half metre. */
function closedPath(points: Point[], radius: number): { samples: PathSample[]; length: number } {
  const dense: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const prev = points[(i - 1 + points.length) % points.length];
    const curr = points[i];
    const next = points[(i + 1) % points.length];
    const inLen = Math.hypot(curr.x - prev.x, curr.z - prev.z);
    const outLen = Math.hypot(next.x - curr.x, next.z - curr.z);
    const r = Math.min(radius, inLen / 2, outLen / 2);
    const a = { x: curr.x + ((prev.x - curr.x) / inLen) * r, z: curr.z + ((prev.z - curr.z) / inLen) * r };
    const b = { x: curr.x + ((next.x - curr.x) / outLen) * r, z: curr.z + ((next.z - curr.z) / outLen) * r };
    for (let t = 0; t <= 1; t += 0.125) {
      // Quadratic Bézier through the corner.
      const u = 1 - t;
      dense.push({ x: u * u * a.x + 2 * u * t * curr.x + t * t * b.x, z: u * u * a.z + 2 * u * t * curr.z + t * t * b.z });
    }
  }
  const samples: PathSample[] = [];
  let distance = 0;
  for (let i = 0; i < dense.length; i++) {
    const p = dense[i];
    const q = dense[(i + 1) % dense.length];
    const segment = Math.hypot(q.x - p.x, q.z - p.z);
    const heading = Math.atan2(q.x - p.x, -(q.z - p.z));
    for (let s = 0; s < segment; s += 0.5) {
      const t = s / segment;
      samples.push({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, heading, distance: distance + s });
    }
    distance += segment;
  }
  return { samples, length: distance };
}

function sampleAt(path: ReturnType<typeof closedPath>, distance: number) {
  const d = ((distance % path.length) + path.length) % path.length;
  let lo = 0, hi = path.samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (path.samples[mid].distance <= d) lo = mid;
    else hi = mid - 1;
  }
  return path.samples[lo];
}

const angle = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export type CarMaterials = { glass: Material; tyre: Material; chrome: Material; head: MeshStandardMaterial; tail: MeshStandardMaterial };
export const carMaterials = (): CarMaterials => ({
  glass: new MeshStandardMaterial({ color: "#1b252d", roughness: 0.05, metalness: 0.9 }),
  tyre: new MeshStandardMaterial({ color: "#16181a", roughness: 0.9 }),
  chrome: new MeshStandardMaterial({ color: "#c9ced3", roughness: 0.2, metalness: 1 }),
  head: new MeshStandardMaterial({ color: "#fffbe8", emissive: new Color("#fff3d0"), emissiveIntensity: 0.3 }),
  tail: new MeshStandardMaterial({ color: "#7a1212", emissive: new Color("#ff2a2a"), emissiveIntensity: 0.4 }),
});

/** A car facing -z (its front), wheels named "wheel" (and "front" for the steered pair). */
export function buildCar(color: string, shared: CarMaterials) {
  const car = new Group();
  const paint = new MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.55, envMapIntensity: 1.2 });
  const body = new Mesh(new RoundedBoxGeometry(1.9, 0.72, 4.3, 3, 0.18), paint);
  body.position.y = 0.62;
  const cabin = new Mesh(new RoundedBoxGeometry(1.66, 0.62, 2.3, 3, 0.22), shared.glass);
  cabin.position.set(0, 1.22, 0.15);
  const roof = new Mesh(new BoxGeometry(1.5, 0.06, 1.7), paint);
  roof.position.set(0, 1.55, 0.2);
  car.add(body, cabin, roof);
  for (const [x, z] of [[-0.88, -1.35], [0.88, -1.35], [-0.88, 1.4], [0.88, 1.4]]) {
    // Pivot (steering) → spinner (rolling) → tyre and hub.
    const pivot = new Group();
    pivot.position.set(x, 0.36, z);
    pivot.name = z < 0 ? "front" : "rear";
    const spinner = new Group();
    spinner.name = "wheel";
    const wheel = new Mesh(new CylinderGeometry(0.36, 0.36, 0.28, 18), shared.tyre);
    wheel.rotation.z = Math.PI / 2;
    const hub = new Mesh(new BoxGeometry(0.3, 0.42, 0.12), shared.chrome);
    spinner.add(wheel, hub);
    pivot.add(spinner);
    car.add(pivot);
  }
  for (const x of [-0.62, 0.62]) {
    const head = new Mesh(new BoxGeometry(0.42, 0.14, 0.06), shared.head);
    head.position.set(x, 0.72, -2.16);
    const tail = new Mesh(new BoxGeometry(0.42, 0.12, 0.06), shared.tail);
    tail.position.set(x, 0.74, 2.16);
    car.add(head, tail);
  }
  car.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return car;
}

/** Traffic on two lane loops and pedestrians on the sidewalks. */
export function createLife(signals?: Signals, seats: SeatSpot[] = []) {
  const group = new Group();
  group.name = "Traffic and pedestrians";
  const random = seeded(31);
  const shared = carMaterials();

  // Right-hand traffic: anticlockwise on the outer lanes, clockwise on the inner lanes.
  const outer = closedPath([{ x: -57.5, z: 47.5 }, { x: 57.5, z: 47.5 }, { x: 57.5, z: -47.5 }, { x: -57.5, z: -47.5 }], 7);
  const inner = closedPath([{ x: -52.5, z: -42.5 }, { x: 52.5, z: -42.5 }, { x: 52.5, z: 42.5 }, { x: -52.5, z: 42.5 }], 5);
  const palette = ["#e9ecef", "#1f2329", "#9aa3ab", "#1c4b7a", "#a3242c", "#f0f0ea", "#2f5d4e", "#5a5f66"];
  const cars = [outer, inner].flatMap((path, lane) =>
    Array.from({ length: 4 }, (_, i) => {
      const mesh = buildCar(palette[(lane * 4 + i) % palette.length], shared);
      group.add(mesh);
      return { mesh, path, distance: (i / 4) * path.length + lane * 20, speed: 9, collider: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, height: 1.6 } as Collider };
    }),
  );

  // Pedestrians.
  const jackets = [
    ["#2c4a6b", "#3d5f85"], ["#7a2f2f", "#954343"], ["#3b3b3b", "#555"], ["#6b5b2c", "#857245"], ["#2f5d4e", "#467565"],
    ["#5b3b6b", "#74528a"], ["#c7c2b8", "#ddd8ce"], ["#24343f", "#364956"], ["#b8432f", "#d0604b"], ["#1f6f8b", "#2f8cab"],
    ["#e0b04a", "#efc66a"], ["#4a4f8c", "#6268a8"], ["#8c4a6b", "#a8638a"], ["#3f7a3a", "#559650"], ["#2b2b33", "#40404c"],
    ["#d97b48", "#e8956a"], ["#6d8ea0", "#86a7b8"], ["#9b2d4a", "#b84866"], ["#e8e2d4", "#f4efe4"], ["#355c7d", "#4a77a0"],
    ["#c06c84", "#d488a0"], ["#6c5b7b", "#84739a"],
  ];
  const ellipse = (cx: number, cz: number, rx: number, rz: number, n = 28) =>
    Array.from({ length: n }, (_, i) => ({ x: cx + Math.cos((i / n) * Math.PI * 2) * rx, z: cz + Math.sin((i / n) * Math.PI * 2) * rz }));
  const routes = [
    // Boulevard loop that steps around the reflecting pool and stops short of the tower.
    closedPath([
      { x: -4.2, z: 50 }, { x: -4.2, z: 33 }, { x: -8.6, z: 29 }, { x: -8.6, z: 15 }, { x: -4.2, z: 11 }, { x: -4.2, z: -70 },
      { x: 4.2, z: -70 }, { x: 4.2, z: 11 }, { x: 8.6, z: 15 }, { x: 8.6, z: 29 }, { x: 4.2, z: 33 }, { x: 4.2, z: 50 },
    ], 2),
    // Promenade loop between the waterfront buildings and the palms.
    closedPath([{ x: -118, z: 54.5 }, { x: 62, z: 54.5 }, { x: 62, z: 72.6 }, { x: -118, z: 72.6 }], 3),
    closedPath([{ x: -48.2, z: 38.2 }, { x: -48.2, z: -38.2 }, { x: 48.2, z: -38.2 }, { x: 48.2, z: 38.2 }], 2),
    // Park path around the pond.
    closedPath(ellipse(-93, 21.5, 25, 13.5), 0),
    // Outer sidewalks around the district.
    closedPath([{ x: -61, z: 51 }, { x: 61, z: 51 }, { x: 61, z: -51 }, { x: -61, z: -51 }], 2),
    // Beach stroll along the wet sand.
    closedPath([{ x: -114, z: 88 }, { x: -74, z: 88 }, { x: -74, z: 88.5 }, { x: -114, z: 88.5 }], 0.2),
    // Sports park walkway (joggers).
    closedPath([{ x: 64.3, z: 46 }, { x: 64.3, z: -108 }, { x: 65.1, z: -108 }, { x: 65.1, z: 46 }], 0.3),
  ];
  const routeOf = [0, 1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4, 5, 6, 1, 3, 4, 2, 0, 6, 5, 3];
  const walkers = jackets.map(([jacket, jacketLight], i) => {
    const avatar = createAvatar({ jacket, jacketLight, seams: "#1c1c1c", backpack: i % 3 === 0, seed: i * 1.7 });
    avatar.group.traverse((object) => {
      if (object instanceof Mesh) object.castShadow = true;
    });
    group.add(avatar.group);
    const route = routeOf[i % routeOf.length];
    const path = routes[route];
    const jogger = route === 6 || i % 7 === 3;
    return {
      avatar,
      path,
      distance: random() * path.length,
      direction: i % 2 ? 1 : -1,
      pace: jogger ? 2.7 + random() * 0.6 : 1.15 + random() * 0.4,
      speed: 0,
      heading: 0,
      collider: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, height: 1.8 } as Collider,
    };
  });

  // People sitting on benches and chatting in small groups.
  const idlers: { avatar: ReturnType<typeof createAvatar>; pose: "seated" | "walk"; talk: number }[] = [];
  const staticColliders: Collider[] = [];
  const sitters = seats.filter((_, i) => i % 5 === 2).slice(0, 7);
  sitters.forEach((seat, i) => {
    seat.taken = true;
    const [jacket, jacketLight] = jackets[(i * 5 + 3) % jackets.length];
    const avatar = createAvatar({ jacket, jacketLight, seams: "#1c1c1c", backpack: false, seed: 40 + i });
    avatar.group.position.set(seat.x, seat.y - 0.08, seat.z);
    avatar.group.rotation.y = -seat.heading;
    avatar.group.traverse((o) => { if (o instanceof Mesh) o.castShadow = true; });
    group.add(avatar.group);
    idlers.push({ avatar, pose: "seated", talk: random() * 10 });
  });
  const pairs: [Point, Point][] = [
    [{ x: -12.5, z: 11 }, { x: -11.3, z: 11.9 }],
    [{ x: 12.5, z: 34.5 }, { x: 13.7, z: 33.6 }],
    [{ x: 17, z: -60 }, { x: 18.2, z: -59.2 }],
    [{ x: -80, z: 36 }, { x: -78.8, z: 36.6 }],
    [{ x: 40, z: 60 }, { x: 41.3, z: 60.4 }],
    [{ x: -108.5, z: 87.4 }, { x: -107.3, z: 88 }],
  ];
  pairs.forEach(([a, b], k) => {
    for (const [self, other] of [[a, b], [b, a]]) {
      const [jacket, jacketLight] = jackets[(k * 3 + (self === a ? 1 : 7)) % jackets.length];
      const avatar = createAvatar({ jacket, jacketLight, seams: "#1c1c1c", backpack: k % 2 === 0, seed: 60 + k * 2 + (self === a ? 0 : 1) });
      avatar.group.position.set(self.x, groundAt(self.x, self.z), self.z);
      avatar.group.rotation.y = -Math.atan2(other.x - self.x, -(other.z - self.z));
      avatar.group.traverse((o) => { if (o instanceof Mesh) o.castShadow = true; });
      group.add(avatar.group);
      idlers.push({ avatar, pose: "walk", talk: random() * 10 });
      staticColliders.push({ minX: self.x - 0.3, maxX: self.x + 0.3, minZ: self.z - 0.3, maxZ: self.z + 0.3, height: 1.8 });
    }
  });

  const colliders: Collider[] = [...cars.map((c) => c.collider), ...walkers.map((w) => w.collider), ...staticColliders];

  return {
    group,
    colliders,
    update(delta: number, obstacles: readonly Point[], darkness: number, frozen: boolean) {
      shared.head.emissiveIntensity = 0.3 + darkness * 4;
      shared.tail.emissiveIntensity = 0.4 + darkness * 2.5;
      for (const car of cars) {
        const here = sampleAt(car.path, car.distance);
        // Brake for the player or the car in front.
        let gap = Infinity;
        const fx = Math.sin(here.heading), fz = -Math.cos(here.heading);
        const ahead = (x: number, z: number) => {
          const dx = x - here.x, dz = z - here.z;
          const along = dx * fx + dz * fz;
          const side = Math.abs(dx * fz - dz * fx);
          return along > 0 && side < 1.9 ? along : Infinity;
        };
        for (const o of obstacles) gap = Math.min(gap, ahead(o.x, o.z) - 1);
        // Stop at the line on red, and on amber unless already too close to stop.
        if (signals) {
          const axis = Math.abs(fx) > 0.7 ? "x" : "z";
          for (const stop of signals.stops) {
            if (stop.axis !== axis) continue;
            const light = signals.state(axis);
            if (light === "green") continue;
            const dx = stop.x - here.x, dz = stop.z - here.z;
            if (Math.abs(dx * fz - dz * fx) > 8) continue;
            const toLine = dx * fx + dz * fz - 7.5;
            if (toLine < -0.5 || toLine > 30) continue;
            if (light === "amber" && toLine < 6) continue;
            gap = Math.min(gap, toLine + 3);
          }
        }
        for (const other of cars) if (other !== car) {
          const p = sampleAt(other.path, other.distance);
          gap = Math.min(gap, ahead(p.x, p.z) - 3.5);
        }
        const target = gap < 3 ? 0 : gap < 12 ? 9 * ((gap - 3) / 9) : 9;
        car.speed += (target - car.speed) * Math.min(1, delta * (target < car.speed ? 5 : 1.4));
        if (!frozen) car.distance += car.speed * delta;
        const at = sampleAt(car.path, car.distance);
        car.mesh.traverse((o) => { if (o.name === "wheel") o.rotation.x -= (car.speed * delta) / 0.36; });
        car.mesh.position.set(at.x, 0.06, at.z);
        car.mesh.rotation.y = -at.heading;
        const alongX = Math.abs(Math.sin(at.heading)) > 0.7;
        const hx = alongX ? 2.2 : 1.0, hz = alongX ? 1.0 : 2.2;
        Object.assign(car.collider, { minX: at.x - hx, maxX: at.x + hx, minZ: at.z - hz, maxZ: at.z + hz });
      }
      for (const walker of walkers) {
        const here = sampleAt(walker.path, walker.distance);
        const forward = walker.direction > 0 ? here.heading : here.heading + Math.PI;
        const blocking = obstacles.some((o) => {
          const dx = o.x - here.x, dz = o.z - here.z;
          return Math.hypot(dx, dz) < 1.4 && dx * Math.sin(forward) - dz * Math.cos(forward) > 0;
        });
        const target = blocking ? 0 : walker.pace;
        walker.speed += (target - walker.speed) * Math.min(1, delta * 4);
        if (!frozen) walker.distance += walker.speed * walker.direction * delta;
        const at = sampleAt(walker.path, walker.distance);
        const facing = walker.direction > 0 ? at.heading : at.heading + Math.PI;
        walker.heading += angle(walker.heading, facing) * Math.min(1, delta * 6);
        walker.avatar.group.position.set(at.x, groundAt(at.x, at.z), at.z);
        walker.avatar.group.rotation.y = -walker.heading;
        walker.avatar.animate(frozen ? 0 : delta, walker.speed, false);
        Object.assign(walker.collider, { minX: at.x - 0.3, maxX: at.x + 0.3, minZ: at.z - 0.3, maxZ: at.z + 0.3 });
      }
      // Idle people: sitters breathe, talkers gesture now and then.
      for (const idler of idlers) {
        idler.talk += delta;
        idler.avatar.animate(frozen ? 0 : delta, 0, idler.pose === "walk" && Math.sin(idler.talk * 0.9) > 0.55, false, idler.pose);
      }
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          (Array.isArray(object.material) ? object.material : [object.material]).forEach((m: Material) => m.dispose());
        }
      });
    },
  };
}
