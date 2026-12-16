import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { createAvatar } from "./exploration-avatar";
import { campusSign, createCampusSign, drawCampusMonogram } from "./exploration-brand";
import { clamp, type Collider, type Point } from "./exploration-motion";
import {
  type BallFlight,
  goalDistance,
  goalHalfWidth,
  hoopDistance,
  hoopHeight,
  kickFootball,
  restingBall,
  throwBasketball,
} from "./town-activity-physics";
import {
  type ActivityId,
  type ActivityInput,
  type ActivityStart,
  cafeDrinks,
  parkSeat,
  townStops,
} from "./town-stops";

type Floor = (x: number, z: number) => number;
type Triple = [number, number, number];
type Stamp = { color: string; position: Triple; scale: Triple; rotation?: Triple };
type Shape = "box" | "post" | "ring" | "loop" | "ball";

const ink = "#334b43";
const cedar = "#915d3d";
const bronze = "#ae8b54";
const paper = "#f2e7ce";
const pale = "#d0d9c3";
const fence = "#527061";
const paint = "#f1dbc2";
const activityLabels: Record<ActivityId, readonly [string, string]> = {
  basketball: ["Juniper Court", "BASKETBALL"],
  football: ["Juniper Ground", "FOOTBALL"],
  park: ["Reading Garden", "PARK BENCH"],
  cafe: ["Wild Fig Café", "DRINKS COUNTER"],
  fishing: ["Fisherman's Landing", "CATCH AND RELEASE"],
  telescope: ["Stargazing Terrace", "PUBLIC TELESCOPE"],
};

function activityTextures(id: ActivityId) {
  if (typeof document === "undefined") return null;
  const [title, subtitle] = activityLabels[id];
  return createCampusSign(512, 176, (context) => {
    drawCampusMonogram(context, 39, 52, 67);
    context.fillStyle = campusSign.parchment;
    context.font = "600 39px Georgia";
    context.fillText(title, 127, 82, 352);
    context.fillStyle = campusSign.brass;
    context.font = "600 24px system-ui";
    context.fillText(subtitle, 127, 126, 352);
  });
}

/** Geometry remains local to each activity so the renderer can cull an entire court. */
function buildMaterials() {
  return {
    standard: new MeshStandardMaterial({ roughness: 0.87 }),
    lit: new MeshStandardMaterial({ roughness: 0.76 }),
    box: new BoxGeometry(1, 1, 1),
    post: new CylinderGeometry(0.5, 0.5, 1, 10),
    ring: new RingGeometry(0.965, 1, 44),
    loop: new TorusGeometry(1, 0.025, 6, 32),
    ball: new IcosahedronGeometry(1, 1),
  };
}

type Models = ReturnType<typeof buildMaterials>;

function scenery(host: Group, models: Models) {
  const batches = new Map<Shape, Stamp[]>();
  const pose = new Object3D();
  const pointA = new Vector3();
  const pointB = new Vector3();
  const normal = new Vector3(0, 1, 0);
  const direction = new Vector3();
  const spin = new Vector3();

  function part(shape: Shape, color: string, position: Triple, scale: Triple, rotation?: Triple) {
    const items = batches.get(shape) ?? [];
    items.push({ color, position, scale, rotation });
    batches.set(shape, items);
  }

  function box(color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    part("box", color, [x, y, z], [w, h, d]);
  }

  function rod(color: string, from: Triple, to: Triple, diameter: number) {
    pointA.set(...from);
    pointB.set(...to);
    direction.subVectors(pointB, pointA);
    const length = direction.length();
    if (length < 0.001) return;
    pose.quaternion.setFromUnitVectors(normal, direction.divideScalar(length));
    spin.set(pose.rotation.x, pose.rotation.y, pose.rotation.z);
    const center = pointA.lerp(pointB, 0.5);
    part("post", color, [center.x, center.y, center.z], [diameter, length, diameter], [spin.x, spin.y, spin.z]);
  }

  function line(color: string, x1: number, z1: number, x2: number, z2: number, y: number, width = 0.05) {
    part(
      "box",
      color,
      [(x1 + x2) / 2, y, (z1 + z2) / 2],
      [width, 0.012, Math.hypot(x2 - x1, z2 - z1)],
      [0, Math.atan2(x2 - x1, z2 - z1), 0],
    );
  }

  function arc(color: string, x: number, z: number, radius: number, start: number, length: number, y: number) {
    const steps = Math.max(10, Math.ceil(length * radius * 2.5));
    for (let i = 0; i < steps; i++) {
      const a = start + (i * length) / steps;
      const b = start + ((i + 1) * length) / steps;
      line(color, x + Math.cos(a) * radius, z + Math.sin(a) * radius, x + Math.cos(b) * radius, z + Math.sin(b) * radius, y);
    }
  }

  function rect(color: string, x: number, z: number, width: number, depth: number, y: number) {
    const w = width / 2;
    const d = depth / 2;
    line(color, x - w, z - d, x + w, z - d, y);
    line(color, x - w, z + d, x + w, z + d, y);
    line(color, x - w, z - d, x - w, z + d, y);
    line(color, x + w, z - d, x + w, z + d, y);
  }

  function sign(id: ActivityId, x: number, y: number, z: number, yaw = 0) {
    const texture = activityTextures(id);
    if (!texture) return;
    for (const side of [-1, 1]) {
      const dx = (side * 0.69) * Math.cos(yaw);
      const dz = -(side * 0.69) * Math.sin(yaw);
      box(ink, x + dx, y * 0.45, z + dz, 0.085, y * 0.91, 0.085);
    }
    part("box", cedar, [x, y, z], [1.92, 0.7, 0.075], [0, yaw, 0]);
    const graphic = new Mesh(new PlaneGeometry(1.82, 0.626), new MeshBasicMaterial({ map: texture }));
    graphic.position.set(x + 0.041 * Math.sin(yaw), y, z + 0.041 * Math.cos(yaw));
    graphic.rotation.y = yaw;
    host.add(graphic);
  }

  function finish() {
    for (const [shape, items] of batches) {
      const mesh = new InstancedMesh(models[shape], shape === "post" ? models.lit : models.standard, items.length);
      mesh.receiveShadow = true;
      for (const [index, item] of items.entries()) {
        pose.position.set(...item.position);
        pose.scale.set(...item.scale);
        pose.rotation.set(...(item.rotation ?? [0, 0, 0]));
        pose.updateMatrix();
        mesh.setMatrixAt(index, pose.matrix);
        mesh.setColorAt(index, colorScratch.set(item.color));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      host.add(mesh);
    }
  }

  return { part, box, rod, line, arc, rect, sign, finish };
}

const colorScratch = new Color();

function mountGround(host: Group, ground: Floor, id: ActivityId) {
  const stop = townStops.find((item) => item.id === id)!;
  const group = new Group();
  group.name = stop.name;
  group.position.set(stop.x, ground(stop.x, stop.z), stop.z);
  host.add(group);
  return group;
}

function groundCollider(zone: Group, x: number, z: number, width: number, depth: number, height: number): Collider {
  return {
    minX: zone.position.x + x - width / 2,
    maxX: zone.position.x + x + width / 2,
    minZ: zone.position.z + z - depth / 2,
    maxZ: zone.position.z + z + depth / 2,
    height: zone.position.y + height,
  };
}

function bench(zone: Group, model: Models, x: number, z: number) {
  const parts = scenery(zone, model);
  for (const dx of [-0.78, 0.78]) {
    parts.box(ink, x + dx, 0.195, z, 0.095, 0.39, 0.56);
    parts.box(ink, x + dx, 0.55, z - 0.265, 0.08, 0.67, 0.10);
  }
  for (const offset of [-0.17, 0, 0.17]) parts.box(cedar, x, 0.433, z + offset, 1.95, 0.055, 0.145);
  for (const y of [0.655, 0.82]) parts.box(cedar, x, y, z - 0.265, 1.95, 0.132, 0.055);
  parts.finish();
}

function bleachers(art: ReturnType<typeof scenery>, x: number, z: number, span: number, side: number) {
  for (let row = 0; row < 3; row++) {
    const foot = x + side * row * 0.64;
    const y = 0.39 + row * 0.32;
    art.box(ink, foot, y * 0.5, z - span * 0.44, 0.56, y, 0.11);
    art.box(ink, foot, y * 0.5, z + span * 0.44, 0.56, y, 0.11);
    art.box(row === 2 ? cedar : "#a78762", foot, y, z, 0.51, 0.075, span);
  }
}

function courtBasketball(zone: Group, model: Models, colliders: Collider[]) {
  const court = scenery(zone, model);
  const y = 0.056;
  const courtCenter = -1.3;
  const radius = 5.45;
  court.box("#b39774", 0, 0.012, courtCenter, 13.52, 0.2, 20.15);
  court.box("#b7745b", 0, 0.115, courtCenter, 12.76, 0.02, 19.5);
  court.box("#bd8166", 0, 0.132, courtCenter, 11.6, 0.02, 18.15);
  court.box("#9b6953", 0, 0.144, -7.38, 3.5, 0.016, 4.24);
  court.rect(paint, 0, courtCenter, 11.4, 17.94, 0.153 + y * 0.2);
  court.rect(paint, 0, -7.38, 3.48, 4.22, 0.154 + y * 0.2);
  court.part("ring", paint, [0, 0.167, courtCenter], [1.52, 1.52, 1.52], [-Math.PI / 2, 0, 0]);
  court.part("ring", "#ffdbb0", [0, 0.168, -0.58], [0.39, 0.39, 0.39], [-Math.PI / 2, 0, 0]);
  court.line(paint, -5.7, courtCenter, 5.7, courtCenter, 0.166);
  court.arc(paint, 0, -9.05, radius, 0, Math.PI, 0.166);
  court.arc(paint, 0, -5.2, 1.45, 0, Math.PI, 0.166);

  // Keep the camera side open as on an outdoor single-basket practice court.
  const rimZ = -hoopDistance;
  const poleZ = rimZ - 1.75;
  const boardZ = rimZ - 0.32;
  court.box(ink, 0, 1.65, poleZ, 0.18, 3.28, 0.19);
  court.rod(fence, [0, 2.85, poleZ], [0, hoopHeight + 0.52, boardZ], 0.13);
  court.box(ink, 0, hoopHeight + 0.41, boardZ, 1.92, 1.09, 0.11);
  court.box(paper, 0, hoopHeight + 0.41, boardZ + 0.062, 1.8, 0.98, 0.03);
  court.box(cedar, 0, hoopHeight + 0.23, boardZ + 0.082, 0.62, 0.45, 0.018);
  court.box(paper, 0, hoopHeight + 0.22, boardZ + 0.095, 0.52, 0.36, 0.017);
  court.part("loop", "#d57e4e", [0, hoopHeight + 0.125, rimZ], [0.32, 0.32, 0.50], [Math.PI / 2, 0, 0]);
  court.part("loop", paint, [0, hoopHeight - 0.20, rimZ], [0.21, 0.21, 0.49], [Math.PI / 2, 0, 0]);
  for (let cord = 0; cord < 9; cord++) {
    const angle = (Math.PI * 2 * cord) / 9;
    court.rod(paint, [0.31 * Math.cos(angle), hoopHeight + 0.10, rimZ + 0.31 * Math.sin(angle)],
      [0.21 * Math.cos(angle + 0.24), hoopHeight - 0.20, rimZ + 0.21 * Math.sin(angle + 0.24)], 0.021);
  }
  colliders.push(groundCollider(zone, 0, poleZ, 0.27, 0.3, 3.32));
  bleachers(court, 5.82, -1.7, 6.7, 1);
  colliders.push(groundCollider(zone, 6.48, -1.7, 1.86, 6.8, 1.09));

  for (const z of [-9.75, 0, 7.8]) {
    for (const x of [-6.63, 6.63]) court.box(fence, x, 0.62, z, 0.072, 1.28, 0.072);
  }
  for (const level of [0.31, 0.98]) court.box(fence, -6.62, level, -0.97, 0.062, 0.051, 17.48);
  court.sign("basketball", -4.23, 1.21, 7.26);
  court.finish();
}

function pitchFootball(zone: Group, model: Models, colliders: Collider[]) {
  const pitch = scenery(zone, model);
  const markings = "#eee8cc";
  pitch.box("#a2a477", 0, 0.011, -2.23, 21.8, 0.14, 20.0);
  for (let i = 0; i < 8; i++) {
    const color = i % 2 === 0 ? "#65866a" : "#75936e";
    pitch.box(color, (i - 3.5) * 2.55, 0.087, -2.23, 2.55, 0.015, 18.8);
  }
  pitch.rect(markings, 0, -2.23, 19.9, 16.94, 0.109);
  pitch.line(markings, -9.95, -2.23, 9.95, -2.23, 0.109);
  pitch.part("ring", markings, [0, 0.111, -2.23], [2.29, 2.29, 2.29], [-Math.PI / 2, 0, 0]);
  pitch.part("ring", markings, [0, 0.112, -0.58], [0.39, 0.39, 0.39], [-Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    const goalZ = side === -1 ? -goalDistance : 6.24;
    const rear = goalZ + side * 1.38;
    const width = goalHalfWidth;
    const height = 2.36;
    const center = goalZ - side * 2.17;
    pitch.rect(markings, 0, center, 10.1, 4.34, 0.109);
    for (const x of [-width, width]) {
      pitch.box(paper, x, height / 2, goalZ, 0.11, height, 0.11);
      pitch.rod(fence, [x, height, goalZ], [x, 0.083, rear], 0.069);
      pitch.rod(fence, [x, 0.083, rear], [x, 0.083, goalZ], 0.069);
      colliders.push(groundCollider(zone, x, goalZ, 0.17, 0.17, height));
    }
    pitch.box(paper, 0, height, goalZ, width * 2 + 0.11, 0.11, 0.11);
    pitch.rod(fence, [-width, 0.087, rear], [width, 0.087, rear], 0.068);
    for (let i = 0; i < 13; i++) {
      const x = (2 * i / 12 - 1) * width;
      pitch.rod(pale, [x, height - 0.1, goalZ - side * 0.1], [x, 0.11, rear], 0.024);
    }
    for (let i = 1; i <= 6; i++) {
      const fraction = i / 7;
      const y = 0.14 + fraction * (height - 0.16);
      const z = rear - side * (1.38 * fraction);
      pitch.rod(pale, [-width, y, z], [width, y, z], 0.022);
    }
  }
  bleachers(pitch, 9.12, -3.1, 7.7, 1);
  colliders.push(groundCollider(zone, 9.78, -3.1, 1.86, 7.78, 1.09));
  pitch.sign("football", -7.2, 1.21, 5.85);
  pitch.finish();
}

function displayBall(host: Group, radius: number, offset: number, basketball: boolean) {
  const group = new Group();
  const ball = new Mesh(
    new SphereGeometry(radius, 16, 12),
    new MeshStandardMaterial({ color: basketball ? "#ce7a45" : "#e5e3cc", roughness: 0.84 }),
  );
  ball.castShadow = true;
  ball.receiveShadow = true;
  group.add(ball);

  if (basketball) {
    const seam = new TorusGeometry(radius + 0.0005, 0.0055, 5, 32);
    const leather = new MeshStandardMaterial({ color: "#513c30", roughness: 0.88 });
    for (const [x, y, z] of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0.89, 0.25]]) {
      const piping = new Mesh(seam, leather);
      piping.rotation.set(x, y, z);
      group.add(piping);
    }
  } else {
    const patch = new CylinderGeometry(radius * 0.29, radius * 0.29, 0.009, 5);
    const leather = new MeshStandardMaterial({ color: "#304039", roughness: 0.88 });
    const direction = new Vector3();
    const north = new Vector3(0, 1, 0);
    for (const normal of [[0, 1, 0], [0, -1, 0], [1, 0.12, 0.35], [-1, -0.1, 0.3], [0.2, 0, -1], [-0.16, 0.08, 1]]) {
      const panel = new Mesh(patch, leather);
      direction.set(normal[0], normal[1], normal[2]).normalize();
      panel.quaternion.setFromUnitVectors(north, direction);
      panel.position.copy(direction).multiplyScalar(radius * 0.972);
      group.add(panel);
    }
  }

  let active: BallFlight | null = null;
  let elapsed = 0;
  const rest = restingBall(radius);
  host.add(group);

  const reset = () => {
    active = null;
    elapsed = 0;
    group.position.set(rest.x, rest.y + offset, rest.z);
    group.rotation.set(0, 0, 0);
  };
  reset();

  return {
    reset,
    play(flight: BallFlight) {
      active = flight;
      elapsed = 0;
    },
    animate(delta: number, motionReduced: boolean) {
      if (!active) return;
      elapsed = motionReduced ? active.duration : Math.min(active.duration, elapsed + delta);
      const point = active.sample(elapsed);
      group.position.set(point.x, offset + point.y, point.z);
      group.rotation.x = ((point.z - rest.z) / radius) * 0.73;
      group.rotation.z = -point.x / radius;
      if (elapsed >= active.duration) active = null;
    },
  };
}

function buildGarden(zone: Group, model: Models, colliders: Collider[]) {
  const garden = scenery(zone, model);
  const seatZ = parkSeat.z - zone.position.z;
  const seat = new Group();
  seat.position.z = seatZ;
  seat.rotation.y = Math.PI - parkSeat.heading;
  zone.add(seat);
  bench(seat, model, 0, 0);
  garden.box("#c9af84", 0, 0.027, -0.95, 4.25, 0.105, 2.19);
  for (const x of [-1.89, 1.89]) {
    garden.box(cedar, x, 0.2, -1.53, 0.53, 0.39, 1.13);
    garden.box("#7d7855", x, 0.407, -1.53, 0.47, 0.041, 1.07);
    for (let i = 0; i < 5; i++) {
      const z = -1.94 + i * 0.205;
      const offset = i % 2 ? 0.06 : -0.04;
      garden.rod("#608069", [x + offset, 0.44, z], [x + offset, 0.68 + (i % 3) * 0.06, z], 0.026);
      garden.part("ball", i % 2 ? "#ce9271" : "#d6ae72", [x + offset, 0.71 + (i % 3) * 0.063, z], [0.075, 0.063, 0.072]);
    }
    colliders.push(groundCollider(zone, x, -1.53, 0.55, 1.15, 0.85));
  }
  colliders.push(groundCollider(zone, 0, seatZ, 1.97, 0.98, 0.9));
  garden.sign("park", 1.68, 1.31, -1.83);
  garden.finish();
}

function buildTelescope(zone: Group, model: Models, colliders: Collider[]) {
  const parts = scenery(zone, model);
  const x = -1.14;
  const z = 0.14;
  parts.part("post", "#b2a388", [x, 0.115, z], [0.79, 0.23, 0.79]);
  parts.part("post", ink, [x, 0.65, z], [0.235, 1, 0.235]);
  parts.part("post", bronze, [x, 1.13, z], [0.34, 0.13, 0.34]);
  const tubeBack: Triple = [x + 0.42, 1.31, z];
  const tubeFront: Triple = [x - 0.62, 1.73, z];
  parts.rod(bronze, tubeBack, tubeFront, 0.28);
  parts.rod(ink, [x + 0.42, 1.31, z], [x + 0.64, 1.23, z], 0.13);
  parts.rod(ink, [x - 0.62, 1.73, z], [x - 0.71, 1.765, z], 0.32);
  parts.rod("#658d8c", [x - 0.71, 1.765, z], [x - 0.74, 1.78, z], 0.265);
  parts.part("ball", paper, [x + 0.015, 1.13, z + 0.22], [0.1, 0.1, 0.1]);
  parts.rod(ink, [x, 1.13, z + 0.05], [x + 0.015, 1.13, z + 0.22], 0.065);
  colliders.push(groundCollider(zone, x, z, 0.74, 0.74, 1.78));
  parts.sign("telescope", 0.64, 1.39, 1.44, Math.PI / 2);
  parts.finish();
}

function makeDock(zone: Group, model: Models, colliders: Collider[]) {
  const dock = scenery(zone, model);
  dock.sign("fishing", -1.4, 1.25, -0.64, Math.PI);
  dock.box(cedar, -1.36, 0.28, 0.64, 0.61, 0.56, 0.54);
  dock.box(ink, -1.36, 0.573, 0.64, 0.65, 0.072, 0.56);
  dock.box(bronze, -1.36, 0.459, 0.922, 0.18, 0.11, 0.032);
  dock.rod(ink, [0.58, 0.1, 0.08], [0.58, 0.6, 0.08], 0.08);
  dock.rod(cedar, [-0.79, 0.09, -0.4], [-0.79, 0.93, -0.25], 0.073);
  dock.rod(bronze, [-0.79, 0.93, -0.25], [-0.79, 1.66, -0.14], 0.023);
  dock.finish();
  colliders.push(groundCollider(zone, -1.36, 0.64, 0.68, 0.58, 0.63));

  const castRod = new Mesh(model.post, new MeshStandardMaterial({ color: cedar, roughness: 0.81 }));
  const rodTip = new Mesh(model.post, new MeshStandardMaterial({ color: bronze, roughness: 0.7 }));
  const ropeMaterial = new MeshBasicMaterial({ color: "#d3c7a5" });
  const line = new Mesh(model.post, ropeMaterial);
  const slack = new Mesh(model.post, ropeMaterial);
  const float = new Group();
  const floatMaterial = new MeshStandardMaterial({ color: "#bd633d", roughness: 0.81 });
  const floatTop = new Mesh(model.ball, floatMaterial);
  floatTop.scale.set(0.067, 0.101, 0.067);
  const floatBand = new Mesh(model.ball, new MeshStandardMaterial({ color: paper, roughness: 0.81 }));
  floatBand.scale.set(0.075, 0.037, 0.075);
  floatBand.position.y = -0.02;
  float.add(floatTop, floatBand);
  const ripple = new Mesh(model.ring, new MeshBasicMaterial({ color: "#dce2c6", transparent: true, opacity: 0.55, depthWrite: false }));
  ripple.rotation.x = -Math.PI / 2;
  const cast = new Group();
  cast.add(rodTip, castRod, line, slack, float, ripple);
  cast.visible = false;
  zone.add(cast);

  let elapsed = 0;
  let attempts = 0;
  const standing = new Vector3(0.6, 0.69, 0.18);
  const split = new Vector3();
  const tip = new Vector3();
  const sag = new Vector3();
  const direction = new Vector3();
  const up = new Vector3(0, 1, 0);
  function beam(mesh: Mesh, a: Vector3, b: Vector3, thickness: number) {
    direction.subVectors(b, a);
    const length = direction.length();
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(up, direction.normalize());
    mesh.scale.set(thickness, length, thickness);
  }

  return {
    cast() {
      elapsed = 0;
      cast.visible = true;
      attempts++;
      return attempts % 3 === 0
        ? "The float dipped, but the fish slipped away. Cast again when you're ready."
        : "A fish took the bait. Caught and released at the landing.";
    },
    animate(delta: number, motionReduced: boolean) {
      if (!cast.visible) return;
      elapsed = motionReduced ? 2.0 : elapsed + delta;
      if (elapsed > 4.8) {
        cast.visible = false;
        return;
      }
      const travel = clamp(elapsed / 0.62, 0, 1);
      const reel = clamp((elapsed - 3.72) / 1.03, 0, 1);
      const dip = Math.exp(-20 * (elapsed - 2.92) ** 2) * 0.19;
      const floatZ = 1.48 + 3.22 * travel * (1 - reel);
      const floatY = -0.27 + Math.sin(Math.PI * travel) * 1.3 + 1.09 * reel - dip;
      float.position.set(0.65 + 0.22 * travel, floatY, floatZ);
      split.set(0.64, 1.36 + 0.35 * reel, 0.71);
      tip.set(0.66, 1.86 + 0.49 * reel - dip, 1.39);
      sag.copy(tip).lerp(float.position, 0.59);
      sag.y -= 0.31 * travel * (1 - reel);
      beam(castRod, standing, split, 0.057);
      beam(rodTip, split, tip, 0.022);
      beam(line, tip, sag, 0.012);
      beam(slack, sag, float.position, 0.012);
      const spread = ((elapsed - 0.62) * 0.76) % 1;
      ripple.visible = travel === 1 && reel < 0.14 && spread >= 0;
      ripple.position.set(float.position.x, -0.26, floatZ);
      ripple.scale.setScalar(0.12 + 0.47 * spread);
      ripple.material.opacity = 0.62 * (1 - spread);
      if (motionReduced) cast.visible = false;
    },
  };
}

function serveAtCafe(zone: Group, model: Models) {
  const art = scenery(zone, model);
  const counterY = 1.217;
  const counterZ = -1.57;
  art.box("#714836", -0.17, counterY + 0.031, counterZ, 1.22, 0.06, 0.4);
  art.box(paper, -0.52, counterY + 0.084, counterZ, 0.36, 0.035, 0.22);
  for (let i = 0; i < 4; i++) {
    art.part("post", i % 2 ? "#dcc8a0" : "#b28664", [-1.06 - i * 0.166, counterY + 0.105, counterZ], [0.09, 0.19, 0.09]);
  }
  art.box("#594a37", 1.49, counterY + 0.2, counterZ - 0.04, 0.76, 0.37, 0.46);
  art.box("#879a84", 1.49, counterY + 0.21, counterZ + 0.2, 0.61, 0.25, 0.033);
  art.part("post", paper, [1.49, counterY + 0.049, counterZ + 0.26], [0.32, 0.07, 0.26]);
  art.sign("cafe", -1.54, 1.69, -1.73);
  art.finish();

  const owner = createAvatar({ jacket: "#a17254", jacketLight: "#b2805f", seams: "#765646", backpack: false, seed: 3.3 });
  owner.group.name = "Wild Fig Café barista";
  owner.group.position.set(0, 0.064, -2.74);
  owner.group.rotation.y = Math.PI;
  zone.add(owner.group);

  const cup = new Group();
  cup.position.set(-0.43, counterY + 0.047, counterZ + 0.035);
  const mug = new Mesh(new CylinderGeometry(0.091, 0.059, 0.128, 14), new MeshStandardMaterial({ color: paper }));
  mug.position.y = 0.078;
  const drink = new Mesh(model.post, new MeshStandardMaterial({ color: "#714934", roughness: 0.35 }));
  drink.position.y = 0.142;
  drink.scale.set(0.171, 0.013, 0.171);
  const handle = new Mesh(model.loop, new MeshStandardMaterial({ color: paper, roughness: 0.59 }));
  handle.position.set(0.1, 0.071, 0);
  handle.scale.set(0.048, 0.048, 0.2);
  const steamMaterial = new MeshBasicMaterial({ color: "#e9ece0", transparent: true, opacity: 0.35, depthWrite: false });
  const steam = Array.from({ length: 3 }, () => new Mesh(model.ball, steamMaterial));
  cup.add(mug, drink, handle, ...steam);
  cup.visible = false;
  zone.add(cup);

  let elapsed = 0;
  let cold = false;
  return {
    serve(choice: string | undefined) {
      const order = cafeDrinks.find((item) => item.id === choice) ?? cafeDrinks[0];
      cold = order.id === "mint";
      drink.material.color.set(order.id === "espresso" ? "#593d2a" : cold ? "#a5ad66" : "#b08353");
      mug.material.color.set(cold ? "#a4b3a5" : paper);
      cup.visible = true;
      elapsed = 0;
      return order.label + " is ready at the counter.";
    },
    animate(delta: number, near: boolean, motionReduced: boolean) {
      owner.group.visible = near;
      if (near) owner.animate(delta, 0, cup.visible && elapsed < 0.52, motionReduced);
      if (!cup.visible) return;
      elapsed += delta;
      for (const [index, vapor] of steam.entries()) {
        vapor.visible = !cold && !motionReduced && elapsed < 13;
        if (!vapor.visible) continue;
        const rise = (elapsed * 0.78 + index / 3) % 1;
        vapor.position.set(Math.sin(rise * 6 + index) * rise * 0.1, 0.16 + rise * 0.32, 0);
        vapor.scale.set(0.018 + rise * 0.024, 0.03 + rise * 0.035, 0.021 + rise * 0.019);
      }
    },
  };
}

export function createTownActivities(ground: Floor) {
  const group = new Group();
  group.name = "Town recreation and activity stations";
  const colliders: Collider[] = [];
  const models = buildMaterials();
  const basketball = mountGround(group, ground, "basketball");
  const football = mountGround(group, ground, "football");
  const park = mountGround(group, ground, "park");
  const cafe = mountGround(group, ground, "cafe");
  const fishing = mountGround(group, ground, "fishing");
  const telescope = mountGround(group, ground, "telescope");

  courtBasketball(basketball, models, colliders);
  pitchFootball(football, models, colliders);
  buildGarden(park, models, colliders);
  buildTelescope(telescope, models, colliders);
  const waiter = serveAtCafe(cafe, models);
  const dock = makeDock(fishing, models, colliders);
  const orangeBall = displayBall(basketball, 0.142, 0.147, true);
  const pitchBall = displayBall(football, 0.155, 0.098, false);

  function start(id: ActivityId, input: ActivityInput): ActivityStart {
    switch (id) {
      case "basketball": {
        const flight = throwBasketball(input);
        orangeBall.play(flight);
        return { message: flight.message, facing: 0, duration: flight.duration + 2 };
      }
      case "football": {
        if (input.choice === "reset") {
          pitchBall.reset();
          return { message: "The ball is back on the spot.", facing: 0, duration: 2.2 };
        }
        const flight = kickFootball(input);
        pitchBall.play(flight);
        return { message: flight.message, facing: 0, duration: flight.duration + 2 };
      }
      case "cafe":
        return { message: waiter.serve(input.choice), facing: 0, duration: 3.8 };
      case "park":
        return { message: "Resting in the reading garden. Move to stand up.", facing: parkSeat.heading, seat: parkSeat, duration: 5 };
      case "fishing":
        return { message: dock.cast(), facing: Math.PI, duration: 5.5 };
      case "telescope":
        return { message: "Looking west over the town from the stargazing terrace.", facing: -Math.PI / 2, duration: 5 };
    }
  }

  return {
    group,
    colliders,
    start,
    update(delta: number, observer: Point, reducedMotion = false) {
      orangeBall.animate(delta, reducedMotion);
      pitchBall.animate(delta, reducedMotion);
      dock.animate(delta, reducedMotion);
      const cafeNear = (observer.x - cafe.position.x) ** 2 + (observer.z - cafe.position.z) ** 2 < 34 ** 2;
      waiter.animate(delta, cafeNear, reducedMotion);
    },
  };
}
