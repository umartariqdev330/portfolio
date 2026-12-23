import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, type Material } from "three";
import type { Collider } from "@/features/world/exploration-motion";
import { rect } from "./layout";

export type Axis = "x" | "z";
export type Light = "green" | "amber" | "red";

/** One cycle: north–south traffic, then east–west traffic (pedestrians cross the stopped road). */
const CYCLE = 27;
function stateOf(axis: Axis, time: number): Light {
  const t = time % CYCLE;
  if (axis === "z") return t < 11 ? "green" : t < 13.5 ? "amber" : "red";
  return t < 13.5 ? "red" : t < 24.5 ? "green" : "amber";
}

/** Junctions and crossings with signals. Cars only need to stop where their loop runs straight through. */
const junctions = [
  { x: -55, z: 45 }, { x: 55, z: 45 }, { x: -55, z: 0 }, { x: 55, z: 0 }, { x: -55, z: -45 }, { x: 55, z: -45 },
];
export const stops: { x: number; z: number; axis: Axis }[] = [
  { x: -55, z: 0, axis: "z" },
  { x: 55, z: 0, axis: "z" },
  { x: 0, z: 45, axis: "x" },
  { x: 0, z: -45, axis: "x" },
];

export function createSignals() {
  const group = new Group();
  group.name = "Traffic signals";
  const metal = new MeshStandardMaterial({ color: "#2a3036", roughness: 0.45, metalness: 0.6 });
  const housing = new MeshStandardMaterial({ color: "#15181c", roughness: 0.6 });
  const palette: Record<Light, string> = { red: "#ff3030", amber: "#ffb020", green: "#2dff7a" };
  const lamps: Record<Axis, Record<Light, MeshStandardMaterial>> = {
    x: { red: lamp(palette.red), amber: lamp(palette.amber), green: lamp(palette.green) },
    z: { red: lamp(palette.red), amber: lamp(palette.amber), green: lamp(palette.green) },
  };
  function lamp(color: string) {
    return new MeshStandardMaterial({ color: "#222", emissive: new Color(color), emissiveIntensity: 0.05, roughness: 0.3 });
  }
  const pole = new CylinderGeometry(0.08, 0.1, 4.6, 10).translate(0, 2.3, 0);
  const arm = new BoxGeometry(0.08, 0.08, 3.4).translate(0, 4.5, 1.7);
  const head = new BoxGeometry(0.36, 1.05, 0.36);
  const bulb = new SphereGeometry(0.11, 12, 8);
  const colliders: Collider[] = [];

  /** A pole whose arm reaches over the road along `facing` (radians about y), showing `axis` lights. */
  function signal(x: number, z: number, facing: number, axis: Axis) {
    const g = new Group();
    g.position.set(x, 0.06, z);
    g.rotation.y = facing;
    const p = new Mesh(pole, metal);
    const a = new Mesh(arm, metal);
    const h = new Mesh(head, housing);
    h.position.set(0, 3.95, 3.1);
    g.add(p, a, h);
    // Lenses on both faces of the head so drivers from either side see them.
    (["red", "amber", "green"] as Light[]).forEach((light, i) => {
      for (const side of [-1, 1]) {
        const b = new Mesh(bulb, lamps[axis][light]);
        b.position.set(side * 0.19, 4.28 - i * 0.32, 3.1);
        b.scale.set(0.4, 1, 1);
        g.add(b);
      }
    });
    g.traverse((o) => { if (o instanceof Mesh) o.castShadow = true; });
    group.add(g);
    colliders.push({ ...rect(x, z, 0.35, 0.35), height: 4.6 });
  }

  // Two signals per junction on opposite corners; each arm reaches over the lanes it controls.
  for (const j of junctions) {
    signal(j.x + 6.4, j.z - 6.4, -Math.PI / 2, "z"); // arm across the avenue, lenses face north and south
    signal(j.x - 6.4, j.z + 6.4, Math.PI, "x"); // arm across the street, lenses face east and west
  }
  // Pedestrian crossings on the boulevard.
  signal(-5.2, 51.4, Math.PI, "x");
  signal(5.2, 38.6, 0, "x");
  signal(-5.2, -38.6, Math.PI, "x");
  signal(5.2, -51.4, 0, "x");

  let time = 0;
  return {
    group,
    colliders,
    stops,
    state: (axis: Axis) => stateOf(axis, time),
    update(delta: number, darkness: number) {
      time += delta;
      for (const axis of ["x", "z"] as Axis[]) {
        const on = stateOf(axis, time);
        for (const light of ["red", "amber", "green"] as Light[]) lamps[axis][light].emissiveIntensity = light === on ? 2.4 + darkness * 2 : 0.04;
      }
    },
    dispose() {
      for (const g of [pole, arm, head, bulb]) g.dispose();
      const materials: Material[] = [metal, housing, ...Object.values(lamps.x), ...Object.values(lamps.z)];
      materials.forEach((m) => m.dispose());
    },
  };
}
export type Signals = ReturnType<typeof createSignals>;
