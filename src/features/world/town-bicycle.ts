import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Point } from "./exploration-motion";

type BikePosition = Point & { y: number; heading: number };
type PartPoint = [number, number, number];
const tireRadius = 0.33;

function batchParts(host: Group) {
  const partsByMaterial = new Map<MeshStandardMaterial, Mesh[]>();
  for (const part of host.children) {
    if (!(part instanceof Mesh)) continue;
    const material = part.material as MeshStandardMaterial;
    const parts = partsByMaterial.get(material) ?? [];
    parts.push(part);
    partsByMaterial.set(material, parts);
  }
  for (const [material, parts] of partsByMaterial) {
    const pieces = parts.map((part) => {
      part.updateMatrix();
      return part.geometry.clone().applyMatrix4(part.matrix);
    });
    const geometry = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    host.remove(...parts);
    host.add(new Mesh(geometry, material));
  }
}

/** A human-scale bicycle using the avatar's local forward direction. */
export function createTownBicycle() {
  const group = new Group();
  group.name = "Town bicycle";
  const chassis = new Group();
  group.add(chassis);
  const tube = new CylinderGeometry(0.5, 0.5, 1, 8);
  const square = new BoxGeometry(1, 1, 1);
  const tire = new TorusGeometry(tireRadius, 0.036, 8, 28);
  const rim = new TorusGeometry(tireRadius - 0.036, 0.016, 6, 24);
  const chainring = new TorusGeometry(0.121, 0.014, 5, 16);
  const paint = new MeshStandardMaterial({ color: "#427d70", roughness: 0.47 });
  const brass = new MeshStandardMaterial({ color: "#b3a174", roughness: 0.45 });
  const rubber = new MeshStandardMaterial({ color: "#293937", roughness: 0.91 });
  const steel = new MeshStandardMaterial({ color: "#879696", roughness: 0.36 });
  const leather = new MeshStandardMaterial({ color: "#986d49", roughness: 0.76 });
  const darkMetal = new MeshStandardMaterial({ color: "#3f5150", roughness: 0.67 });
  const reflector = new MeshStandardMaterial({ color: "#f0bd72", emissive: "#ecab6a", emissiveIntensity: 0.31 });
  const tail = new MeshStandardMaterial({ color: "#b86652", emissive: "#993d2c", emissiveIntensity: 0.24 });
  const start = new Vector3();
  const end = new Vector3();
  const direction = new Vector3();
  const up = new Vector3(0, 1, 0);

  function rod(host: Group, material: MeshStandardMaterial, from: PartPoint, to: PartPoint, width: number) {
    const part = new Mesh(tube, material);
    start.set(...from);
    end.set(...to);
    direction.subVectors(end, start);
    part.position.addVectors(start, end).multiplyScalar(0.5);
    part.scale.set(width, direction.length(), width);
    part.quaternion.setFromUnitVectors(up, direction.normalize());
    host.add(part);
  }

  function box(host: Group, material: MeshStandardMaterial, at: PartPoint, scale: PartPoint) {
    const part = new Mesh(square, material);
    part.position.set(...at);
    part.scale.set(...scale);
    host.add(part);
    return part;
  }

  function wheel(z: number) {
    const wheel = new Group();
    wheel.position.set(0, tireRadius + 0.038, z);
    const tread = new Mesh(tire, rubber);
    const metal = new Mesh(rim, brass);
    tread.rotation.y = metal.rotation.y = Math.PI / 2;
    wheel.add(tread, metal);
    for (let index = 0; index < 8; index++) {
      const angle = index * Math.PI / 4;
      rod(wheel, steel, [index % 2 ? 0.032 : -0.032, 0, 0], [0, Math.cos(angle) * 0.28, Math.sin(angle) * 0.28], 0.009);
    }
    rod(wheel, steel, [-0.061, 0, 0], [0.061, 0, 0], 0.087);
    group.add(wheel);
    return wheel;
  }
  const front = wheel(-0.655);
  const rear = wheel(0.655);

  const crank: PartPoint = [0, 0.43, -0.02];
  const seatTube: PartPoint = [0, 0.77, 0.235];
  const head: PartPoint = [0, 0.84, -0.47];
  rod(chassis, paint, crank, seatTube, 0.08);
  rod(chassis, paint, crank, [0, 0.66, -0.51], 0.104);
  rod(chassis, paint, seatTube, head, 0.065);
  rod(chassis, darkMetal, [0, 0.67, -0.51], [0, 0.96, -0.45], 0.066);
  for (const x of [-0.056, 0.056]) {
    rod(chassis, paint, [x, tireRadius + 0.037, 0.655], seatTube, 0.055);
    rod(chassis, paint, [x, tireRadius + 0.037, 0.655], crank, 0.055);
    rod(chassis, paint, [x, tireRadius + 0.037, -0.655], [0, 0.741, -0.49], 0.065);
  }
  rod(chassis, darkMetal, seatTube, [0, 0.88, 0.265], 0.055);
  box(chassis, leather, [0, 0.902, 0.263], [0.22, 0.06, 0.29]);
  box(chassis, leather, [0, 0.908, 0.083], [0.108, 0.05, 0.094]);
  rod(chassis, darkMetal, [0, 0.94, -0.45], [0, 1.007, -0.62], 0.043);
  rod(chassis, darkMetal, [-0.29, 1.012, -0.598], [0.29, 1.012, -0.598], 0.044);
  for (const x of [-0.254, 0.254]) {
    box(chassis, rubber, [x, 1.012, -0.593], [0.12, 0.061, 0.065]);
  }
  box(chassis, reflector, [0, 0.931, -0.64], [0.14, 0.12, 0.12]);
  box(chassis, tail, [0, 0.784, 0.453], [0.125, 0.061, 0.088]);
  box(chassis, steel, [0, 0.73, 0.619], [0.225, 0.039, 0.5]);
  for (const [x, z] of [[-0.1, 0.47], [0.1, 0.47], [-0.1, 0.795], [0.1, 0.795]]) {
    rod(chassis, darkMetal, [x, 0.73, z], [x * 0.58, 0.405, 0.646], 0.026);
  }
  const ring = new Mesh(chainring, steel);
  ring.position.set(0.107, crank[1], crank[2]);
  ring.rotation.y = Math.PI / 2;
  chassis.add(ring);
  const pedals = new Group();
  pedals.position.set(...crank);
  for (const side of [-1, 1]) {
    rod(pedals, steel, [side * 0.095, 0, 0], [side * 0.093, 0, side * 0.155], 0.031);
    box(pedals, rubber, [side * 0.138, 0, side * 0.155], [0.13, 0.04, 0.093]);
  }
  chassis.add(pedals);
  for (const part of [front, rear, pedals, chassis]) batchParts(part);
  for (const geometry of [tube, square, tire, rim, chainring]) geometry.dispose();

  let roll = 0;
  let cadence = 0;
  function update(actor: BikePosition, speed = 0, delta = 0) {
    group.position.set(actor.x, actor.y, actor.z);
    group.rotation.y = -actor.heading;
    roll = (roll - delta * speed / tireRadius) % (Math.PI * 2);
    cadence = (cadence + delta * speed * 1.09) % (Math.PI * 2);
    front.rotation.x = rear.rotation.x = roll;
    pedals.rotation.x = cadence;
  }
  return { group, update };
}
