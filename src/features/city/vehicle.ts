import { Group, Mesh, type Material, type Object3D } from "three";
import { clamp, type Collider, type Point } from "@/features/world/exploration-motion";
import { world } from "./layout";
import { buildCar, carMaterials } from "./life";

export type DriveInput = { throttle: number; steer: number; boost: boolean; brake: boolean };

type Car = {
  id: string;
  name: string;
  mesh: Group;
  x: number;
  z: number;
  heading: number;
  speed: number;
  steer: number;
  wheels: Object3D[];
  fronts: Object3D[];
  collider: Collider;
  top: number;
};

/** Parked, drivable cars. Spots are on open paving, clear of trees, lamps and benches. */
const spots = [
  { name: "Coupe", color: "#c8202b", x: -10.5, z: 61, heading: 0, top: 31 },
  { name: "Sedan", color: "#e9ecef", x: 11.5, z: 61, heading: 0, top: 25 },
  { name: "Estate", color: "#1c4b7a", x: 17.5, z: 61, heading: 0, top: 24 },
  { name: "Roadster", color: "#f2b632", x: 17, z: -64, heading: Math.PI, top: 33 },
  { name: "SUV", color: "#2f5d4e", x: -100, z: -10.5, heading: Math.PI / 2, top: 26 },
];

const HALF_LENGTH = 2.2;
const HALF_WIDTH = 0.95;
const WHEELBASE = 2.75;

export function createVehicles() {
  const group = new Group();
  group.name = "Drivable cars";
  const shared = carMaterials();
  const cars: Car[] = spots.map((spot, i) => {
    const mesh = buildCar(spot.color, shared);
    group.add(mesh);
    const wheels: Object3D[] = [];
    const fronts: Object3D[] = [];
    mesh.traverse((o) => {
      if (o.name === "wheel") wheels.push(o);
      if (o.name === "front") fronts.push(o);
    });
    return { id: `car-${i}`, name: spot.name, mesh, x: spot.x, z: spot.z, heading: spot.heading, speed: 0, steer: 0, wheels, fronts, collider: { minX: 0, maxX: 0, minZ: 0, maxZ: 0, height: 1.6 }, top: spot.top };
  });

  function place(car: Car) {
    car.mesh.position.set(car.x, 0.06, car.z);
    car.mesh.rotation.y = -car.heading;
    // Axis-aligned bounds of the rotated body.
    const c = Math.abs(Math.cos(car.heading)), s = Math.abs(Math.sin(car.heading));
    const hx = HALF_WIDTH * c + HALF_LENGTH * s, hz = HALF_WIDTH * s + HALF_LENGTH * c;
    Object.assign(car.collider, { minX: car.x - hx, maxX: car.x + hx, minZ: car.z - hz, maxZ: car.z + hz });
  }
  cars.forEach(place);

  /** Three circles along the body, tested against axis-aligned solids. */
  function hits(x: number, z: number, heading: number, solids: readonly Collider[]) {
    const fx = Math.sin(heading), fz = -Math.cos(heading);
    if (x < world.minX + 1.2 || x > world.maxX - 1.2 || z < world.minZ + 1.2 || z > world.maxZ - 1.2) return true;
    for (const offset of [-1.35, 0, 1.35]) {
      const cx = x + fx * offset, cz = z + fz * offset;
      for (const solid of solids) {
        if (solid.height !== undefined && solid.height < 0.25) continue;
        const dx = cx - clamp(cx, solid.minX, solid.maxX);
        const dz = cz - clamp(cz, solid.minZ, solid.maxZ);
        if (dx * dx + dz * dz < 0.98 * 0.98) return true;
      }
    }
    return false;
  }

  return {
    group,
    cars,
    colliders: cars.map((c) => c.collider),
    /** The nearest car whose door is within reach of a walking player. */
    nearest(p: Point, reach = 3.2) {
      let best: Car | null = null;
      let distance = reach;
      for (const car of cars) {
        const d = Math.hypot(p.x - car.x, p.z - car.z);
        if (d < distance) { distance = d; best = car; }
      }
      return best;
    },
    /** Arcade handling; returns how hard the car hit something (0 when it did not). */
    drive(car: Car, input: DriveInput, delta: number, solids: readonly Collider[]) {
      const top = input.boost ? car.top * 1.3 : car.top;
      const throttle = clamp(input.throttle, -1, 1);
      if (throttle > 0.05) car.speed += (car.speed < 0 ? 18 : 9.5 * (1 - Math.max(0, car.speed) / (top * 1.05))) * throttle * delta;
      else if (throttle < -0.05) car.speed += (car.speed > 0.5 ? 18 : 6) * throttle * delta;
      else car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), (2.2 + Math.abs(car.speed) * 0.04) * delta);
      if (input.brake) car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), 24 * delta);
      car.speed = clamp(car.speed, -8, top);
      // Less steering lock at speed keeps it controllable.
      const lock = 0.6 / (1 + Math.abs(car.speed) * 0.045);
      car.steer += (clamp(input.steer, -1, 1) * lock - car.steer) * Math.min(1, delta * 8);
      const turn = (car.speed / WHEELBASE) * Math.tan(car.steer) * (input.brake && Math.abs(car.speed) > 6 ? 1.6 : 1);
      const heading = car.heading + turn * delta;
      const step = car.speed * delta;
      const x = car.x + Math.sin(heading) * step;
      const z = car.z - Math.cos(heading) * step;
      let impact = 0;
      if (!hits(x, z, heading, solids)) {
        car.x = x; car.z = z; car.heading = heading;
      } else if (!hits(x, car.z, heading, solids)) {
        car.x = x; car.heading = heading; car.speed *= 0.9; impact = 0.1;
      } else if (!hits(car.x, z, heading, solids)) {
        car.z = z; car.heading = heading; car.speed *= 0.9; impact = 0.1;
      } else {
        impact = Math.abs(car.speed);
        car.speed *= -0.25;
        if (!hits(car.x, car.z, heading, solids)) car.heading = heading;
      }
      for (const wheel of car.wheels) wheel.rotation.x -= (car.speed * delta) / 0.36;
      for (const front of car.fronts) front.rotation.y = car.steer * 1.2;
      place(car);
      return impact;
    },
    /** A free spot beside the car for the driver to step out to. */
    exitPoint(car: Car, blocked: (x: number, z: number) => boolean) {
      const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
      const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
      for (const [r, f] of [[-1.9, 0.3], [1.9, 0.3], [0, 3.2], [0, -3.2], [-2.6, -1.5], [2.6, -1.5]]) {
        const x = car.x + rx * r + fx * f, z = car.z + rz * r + fz * f;
        if (!blocked(x, z)) return { x, z };
      }
      return { x: car.x - rx * 1.9, z: car.z - rz * 1.9 };
    },
    hits,
    update(darkness: number) {
      shared.head.emissiveIntensity = 0.3 + darkness * 4;
      shared.tail.emissiveIntensity = 0.4 + darkness * 2.5;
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
export type Vehicles = ReturnType<typeof createVehicles>;
export type DrivableCar = Vehicles["cars"][number];
