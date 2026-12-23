import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { createAvatar } from "@/features/world/exploration-avatar";
import type { Collider } from "@/features/world/exploration-motion";
import { court, games, inside, lane, parkour, parkourFinish, parkourStart, pitch, rect, type GameId, type Rect } from "./layout";
import { FLOOR } from "./ground";

export type PlayerState = { x: number; y: number; z: number; vx: number; vz: number; heading: number; grounded: boolean };
export type GameHud = {
  id: GameId;
  name: string;
  how: string;
  stats: { label: string; value: string }[];
  charge: number | null;
  sweet: [number, number] | null;
  message: string | null;
};

const GRAVITY = 9.81;
type Box = { min: Vector3; max: Vector3 };
const boxOf = (minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Box => ({
  min: new Vector3(minX, minY, minZ),
  max: new Vector3(maxX, maxY, maxZ),
});

type Ball = {
  mesh: Mesh;
  p: Vector3;
  v: Vector3;
  r: number;
  bounce: number;
  roll: number;
  held: boolean;
};

const closest = new Vector3();
const normal = new Vector3();
const axis = new Vector3();
const spin = new Quaternion();

function collideBox(ball: Ball, box: Box) {
  closest.copy(ball.p).clamp(box.min, box.max);
  normal.subVectors(ball.p, closest);
  let distance = normal.length();
  if (distance >= ball.r) return false;
  if (distance < 1e-5) {
    // Centre inside the box: push out along the shallowest axis.
    const exits = [
      [ball.p.x - box.min.x, -1, 0, 0], [box.max.x - ball.p.x, 1, 0, 0],
      [ball.p.y - box.min.y, 0, -1, 0], [box.max.y - ball.p.y, 0, 1, 0],
      [ball.p.z - box.min.z, 0, 0, -1], [box.max.z - ball.p.z, 0, 0, 1],
    ].sort((a, b) => a[0] - b[0])[0];
    normal.set(exits[1], exits[2], exits[3]);
    distance = -exits[0];
  } else normal.divideScalar(distance);
  ball.p.addScaledVector(normal, ball.r - distance);
  const vn = ball.v.dot(normal);
  if (vn < 0) ball.v.addScaledVector(normal, -(1 + ball.bounce) * vn);
  return true;
}

function collidePoint(ball: Ball, point: Vector3, radius: number, bounce = ball.bounce) {
  normal.subVectors(ball.p, point);
  const distance = normal.length();
  const limit = ball.r + radius;
  if (distance >= limit || distance < 1e-6) return false;
  normal.divideScalar(distance);
  ball.p.addScaledVector(normal, limit - distance);
  const vn = ball.v.dot(normal);
  if (vn < 0) ball.v.addScaledVector(normal, -(1 + bounce) * vn);
  return true;
}

function collidePost(ball: Ball, x: number, z: number, radius: number, top: number) {
  if (ball.p.y - ball.r > top) return;
  closest.set(x, Math.min(Math.max(ball.p.y, 0), top), z);
  collidePoint(ball, closest, radius);
}

/** Pushes a resting or rolling ball away from the player's legs, carrying the player's pace. */
function collidePlayer(ball: Ball, player: PlayerState, strength = 1.15) {
  if (ball.held || ball.p.y - ball.r > player.y + 1.7) return false;
  const dx = ball.p.x - player.x, dz = ball.p.z - player.z;
  const distance = Math.hypot(dx, dz);
  const limit = ball.r + 0.36;
  if (distance >= limit || distance < 1e-5) return false;
  const nx = dx / distance, nz = dz / distance;
  ball.p.x = player.x + nx * limit;
  ball.p.z = player.z + nz * limit;
  const push = (player.vx * nx + player.vz * nz) * strength;
  const vn = ball.v.x * nx + ball.v.z * nz;
  if (push > vn) {
    ball.v.x += nx * (push - vn) + player.vx * 0.12;
    ball.v.z += nz * (push - vn) + player.vz * 0.12;
  } else if (vn < 0) {
    ball.v.x -= nx * vn * 1.4;
    ball.v.z -= nz * vn * 1.4;
  }
  return true;
}

function stepBall(ball: Ball, dt: number, boxes: Box[], groundY = FLOOR) {
  ball.v.y -= GRAVITY * dt;
  ball.p.addScaledVector(ball.v, dt);
  if (ball.p.y - ball.r < groundY) {
    ball.p.y = groundY + ball.r;
    if (ball.v.y < -0.6) ball.v.y = -ball.v.y * ball.bounce;
    else ball.v.y = 0;
    const friction = Math.exp(-ball.roll * dt);
    ball.v.x *= friction;
    ball.v.z *= friction;
    if (Math.hypot(ball.v.x, ball.v.z) < 0.03) ball.v.x = ball.v.z = 0;
  } else {
    ball.v.multiplyScalar(Math.exp(-0.05 * dt));
  }
  for (const box of boxes) collideBox(ball, box);
}

function rollMesh(ball: Ball, dt: number) {
  ball.mesh.position.copy(ball.p);
  const speed = Math.hypot(ball.v.x, ball.v.z);
  if (speed < 0.01) return;
  axis.set(ball.v.z, 0, -ball.v.x).normalize();
  spin.setFromAxisAngle(axis, (speed * dt) / ball.r);
  ball.mesh.quaternion.premultiply(spin);
}

function canvasMap(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function ballTexture(kind: "football" | "basketball" | "bowling") {
  return canvasMap(512, 256, (ctx) => {
    if (kind === "football") {
      ctx.fillStyle = "#f4f4f0";
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#16181b";
      for (let i = 0; i < 12; i++) {
        const x = (i % 6) * 86 + (i > 5 ? 43 : 0), y = i > 5 ? 175 : 75;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) ctx.lineTo(x + Math.cos((k / 5) * 6.283) * 24, y + Math.sin((k / 5) * 6.283) * 24);
        ctx.fill();
      }
    } else if (kind === "basketball") {
      ctx.fillStyle = "#d8692a";
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = "#2a1a10";
      ctx.lineWidth = 6;
      for (const x of [128, 256, 384]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(512, 128); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(256, 128, 120, 128, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      const gradient = ctx.createLinearGradient(0, 0, 512, 256);
      gradient.addColorStop(0, "#1c2f8a");
      gradient.addColorStop(0.5, "#5a2fb0");
      gradient.addColorStop(1, "#1c2f8a");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#0b0b12";
      for (const [x, y] of [[250, 70], [275, 62], [268, 95]]) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.fill(); }
    }
  });
}

function netTexture() {
  const map = canvasMap(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(240,244,248,0.85)";
    ctx.lineWidth = 3;
    for (let i = 0; i <= 128; i += 16) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}

/** Bursts of confetti for goals, baskets, strikes and finishes. */
function createConfetti(group: Group) {
  const count = 260;
  const geometry = new BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  const velocities = Array.from({ length: count }, () => new Vector3());
  const material = new PointsMaterial({ size: 0.18, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  group.add(points);
  let life = 0;
  const palette = ["#3fd0ee", "#ffcf7a", "#ff5f8a", "#7cf0a0", "#ffffff"].map((c) => new Color(c));
  return {
    burst(x: number, y: number, z: number) {
      life = 2.4;
      for (let i = 0; i < count; i++) {
        positions.set([x, y, z], i * 3);
        const c = palette[i % palette.length];
        colors.set([c.r, c.g, c.b], i * 3);
        velocities[i].set((Math.random() - 0.5) * 7, 3 + Math.random() * 6, (Math.random() - 0.5) * 7);
      }
      geometry.attributes.color.needsUpdate = true;
    },
    update(dt: number) {
      if (life <= 0) return;
      life -= dt;
      material.opacity = Math.min(1, life);
      for (let i = 0; i < count; i++) {
        velocities[i].y -= 6 * dt;
        velocities[i].multiplyScalar(Math.exp(-1.2 * dt));
        positions[i * 3] += velocities[i].x * dt;
        positions[i * 3 + 1] += velocities[i].y * dt;
        positions[i * 3 + 2] += velocities[i].z * dt;
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

type Fence = { rect: Rect; height: number; gaps: { side: "n" | "s" | "e" | "w"; from: number; to: number }[] };

/** Builds a net fence, its player colliders and its ball walls. */
function buildFence(group: Group, materials: { post: Material; net: Material }, fence: Fence) {
  const colliders: Collider[] = [];
  const walls: Box[] = [];
  const posts: Vector2[] = [];
  const sides = [
    { side: "n" as const, from: fence.rect.minX, to: fence.rect.maxX, fixed: fence.rect.minZ, alongX: true },
    { side: "s" as const, from: fence.rect.minX, to: fence.rect.maxX, fixed: fence.rect.maxZ, alongX: true },
    { side: "w" as const, from: fence.rect.minZ, to: fence.rect.maxZ, fixed: fence.rect.minX, alongX: false },
    { side: "e" as const, from: fence.rect.minZ, to: fence.rect.maxZ, fixed: fence.rect.maxX, alongX: false },
  ];
  for (const s of sides) {
    const gaps = fence.gaps.filter((g) => g.side === s.side).sort((a, b) => a.from - b.from);
    const spans: [number, number][] = [];
    let start = s.from;
    for (const g of gaps) { spans.push([start, g.from]); start = g.to; }
    spans.push([start, s.to]);
    for (const [a, b] of spans) {
      if (b - a < 0.2) continue;
      const length = b - a, mid = (a + b) / 2;
      const net = new Mesh(new PlaneGeometry(length, fence.height), materials.net);
      (net.material as MeshBasicMaterial).map!.repeat.set(length / 1.2, fence.height / 1.2);
      net.position.set(s.alongX ? mid : s.fixed, fence.height / 2, s.alongX ? s.fixed : mid);
      net.rotation.y = s.alongX ? 0 : Math.PI / 2;
      group.add(net);
      for (let t = a; t <= b + 0.01; t += Math.max(2.5, length / Math.ceil(length / 3))) posts.push(s.alongX ? new Vector2(t, s.fixed) : new Vector2(s.fixed, t));
      const r = s.alongX ? { minX: a, maxX: b, minZ: s.fixed - 0.15, maxZ: s.fixed + 0.15 } : { minX: s.fixed - 0.15, maxX: s.fixed + 0.15, minZ: a, maxZ: b };
      colliders.push({ ...r, height: fence.height });
      walls.push(boxOf(r.minX, 0, r.minZ, r.maxX, fence.height, r.maxZ));
    }
  }
  const postMesh = new InstancedMesh(new CylinderGeometry(0.05, 0.05, fence.height + 0.1, 8).translate(0, (fence.height + 0.1) / 2, 0), materials.post, posts.length);
  const dummy = new Object3D();
  posts.forEach((p, i) => { dummy.position.set(p.x, 0, p.y); dummy.updateMatrix(); postMesh.setMatrixAt(i, dummy.matrix); });
  postMesh.castShadow = true;
  group.add(postMesh);
  return { colliders, walls };
}

export function createGames() {
  const group = new Group();
  group.name = "Sports park";
  const colliders: Collider[] = [];
  const confetti = createConfetti(group);
  const netMap = netTexture();
  const materials = {
    post: new MeshStandardMaterial({ color: "#d9dde1", roughness: 0.3, metalness: 0.8 }),
    net: new MeshBasicMaterial({ map: netMap, transparent: true, side: DoubleSide, depthWrite: false, opacity: 0.75 }),
  };
  const white = new MeshStandardMaterial({ color: "#f4f4f2", roughness: 0.35, metalness: 0.4 });
  const surface = (map: CanvasTexture, width: number, depth: number, x: number, z: number, y = 0.075, roughness = 0.85) => {
    const mesh = new Mesh(new PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map, roughness }));
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // ───────────── Football ─────────────
  const pitchRect = rect(pitch.x, pitch.z, pitch.width, pitch.length);
  surface(canvasMap(520, 800, (ctx) => {
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? "#3f8a3a" : "#4a9842"; ctx.fillRect(0, i * 80, 520, 80); }
    ctx.strokeStyle = "#f4f6f2"; ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 500, 780);
    ctx.beginPath(); ctx.moveTo(10, 400); ctx.lineTo(510, 400); ctx.stroke();
    ctx.beginPath(); ctx.arc(260, 400, 70, 0, 6.283); ctx.stroke();
    for (const y of [10, 790]) {
      const dir = y === 10 ? 1 : -1;
      ctx.strokeRect(130, y, 260, dir * 130);
      ctx.strokeRect(195, y, 130, dir * 50);
      ctx.beginPath(); ctx.arc(260, y + dir * 95, 4, 0, 6.283); ctx.fillStyle = "#fff"; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(260, 400, 5, 0, 6.283); ctx.fill();
  }), pitch.width + 1, pitch.length + 1, pitch.x, pitch.z, 0.075, 0.95);
  const pitchFence = buildFence(group, materials, {
    rect: { minX: pitchRect.minX - 2, maxX: pitchRect.maxX + 2, minZ: pitchRect.minZ - 3, maxZ: pitchRect.maxZ + 3 },
    height: 3.2,
    gaps: [{ side: "w", from: pitch.z - 2, to: pitch.z + 2 }, { side: "e", from: pitch.z - 2, to: pitch.z + 2 }],
  });
  colliders.push(...pitchFence.colliders);
  const footballWalls = [...pitchFence.walls];
  const goals = [-1, 1].map((end) => {
    const lineZ = end < 0 ? pitchRect.minZ : pitchRect.maxZ;
    const backZ = lineZ + end * 1.9;
    const half = pitch.goalWidth / 2;
    const gx = pitch.x;
    const frame = new Group();
    const postGeometry = new CylinderGeometry(0.07, 0.07, pitch.goalHeight, 12);
    for (const sx of [-1, 1]) {
      const post = new Mesh(postGeometry, white);
      post.position.set(gx + sx * half, pitch.goalHeight / 2, lineZ);
      post.castShadow = true;
      frame.add(post);
    }
    const bar = new Mesh(new CylinderGeometry(0.07, 0.07, pitch.goalWidth, 12), white);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(gx, pitch.goalHeight, lineZ);
    bar.castShadow = true;
    frame.add(bar);
    const netMat = materials.net.clone();
    netMat.map = netMap.clone();
    netMat.map.repeat.set(pitch.goalWidth / 0.5, pitch.goalHeight / 0.5);
    const back = new Mesh(new PlaneGeometry(pitch.goalWidth, pitch.goalHeight), netMat);
    back.position.set(gx, pitch.goalHeight / 2, backZ);
    const top = new Mesh(new PlaneGeometry(pitch.goalWidth, 1.9), netMat);
    top.rotation.x = Math.PI / 2;
    top.position.set(gx, pitch.goalHeight, (lineZ + backZ) / 2);
    frame.add(back, top);
    for (const sx of [-1, 1]) {
      const side = new Mesh(new PlaneGeometry(1.9, pitch.goalHeight), netMat);
      side.rotation.y = Math.PI / 2;
      side.position.set(gx + sx * half, pitch.goalHeight / 2, (lineZ + backZ) / 2);
      frame.add(side);
    }
    group.add(frame);
    const zA = Math.min(lineZ, backZ), zB = Math.max(lineZ, backZ);
    footballWalls.push(
      boxOf(gx - half, 0, backZ - 0.05, gx + half, pitch.goalHeight, backZ + 0.05),
      boxOf(gx - half - 0.05, 0, zA, gx - half + 0.05, pitch.goalHeight, zB),
      boxOf(gx + half - 0.05, 0, zA, gx + half + 0.05, pitch.goalHeight, zB),
      boxOf(gx - half, pitch.goalHeight, zA, gx + half, pitch.goalHeight + 0.1, zB),
    );
    colliders.push(
      { minX: gx - half, maxX: gx + half, minZ: Math.min(backZ - 0.1, backZ + 0.1), maxZ: Math.max(backZ - 0.1, backZ + 0.1), height: pitch.goalHeight },
      { minX: gx - half - 0.1, maxX: gx - half + 0.1, minZ: zA, maxZ: zB, height: pitch.goalHeight },
      { minX: gx + half - 0.1, maxX: gx + half + 0.1, minZ: zA, maxZ: zB, height: pitch.goalHeight },
    );
    return { end, lineZ, half, gx };
  });
  const football: Ball = {
    mesh: new Mesh(new SphereGeometry(0.22, 32, 16), new MeshStandardMaterial({ map: ballTexture("football"), roughness: 0.45 })),
    p: new Vector3(pitch.x, FLOOR + 0.22, pitch.z), v: new Vector3(), r: 0.22, bounce: 0.62, roll: 0.55, held: false,
  };
  football.mesh.castShadow = true;
  group.add(football.mesh);
  // A goalkeeper guards the north goal and shuffles to track the ball.
  const keeper = createAvatar({ jacket: "#e8c22c", jacketLight: "#f2d55a", seams: "#5c4a0c", seed: 4 });
  keeper.group.traverse((o) => { if (o instanceof Mesh) o.castShadow = true; });
  group.add(keeper.group);
  const keeperState = { x: pitch.x, speed: 0 };
  const keeperLine = pitchRect.minZ + 0.7;
  const keeperCollider: Collider = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, height: 1.9 };
  colliders.push(keeperCollider);
  const footballScore = { goals: 0, shots: 0, saves: 0 };
  let footballReset = 0;

  // ───────────── Basketball ─────────────
  const courtRect = rect(court.x, court.z, court.width, court.length);
  surface(canvasMap(512, 480, (ctx) => {
    ctx.fillStyle = "#2b5d8c"; ctx.fillRect(0, 0, 512, 480);
    ctx.fillStyle = "#c2552d"; ctx.fillRect(196, 0, 120, 186);
    ctx.strokeStyle = "#f2f2ee"; ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 496, 464);
    ctx.strokeRect(196, 8, 120, 178);
    ctx.beginPath(); ctx.arc(256, 186, 58, 0, Math.PI); ctx.stroke();
    // Three-point arc: 6 m from the hoop (hoop is ~1.3 m from the baseline).
    const px = 512 / court.width;
    ctx.beginPath(); ctx.arc(256, 8 + 1.3 * px, 6 * px, 0.08, Math.PI - 0.08); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8 + 1.1 * px, 8); ctx.lineTo(8 + 1.1 * px, 8 + 1.3 * px + 0.5 * px); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(504 - 1.1 * px, 8); ctx.lineTo(504 - 1.1 * px, 8 + 1.3 * px + 0.5 * px); ctx.stroke();
  }), court.width, court.length, court.x, court.z, 0.076, 0.6);
  const courtFence = buildFence(group, materials, {
    rect: { minX: courtRect.minX - 1, maxX: courtRect.maxX + 1, minZ: courtRect.minZ - 1, maxZ: courtRect.maxZ + 1 },
    height: 3.6,
    gaps: [{ side: "s", from: court.x - 2, to: court.x + 2 }],
  });
  colliders.push(...courtFence.colliders);
  const hoop = new Vector3(court.hoop.x, court.hoop.y, court.hoop.z);
  const boardZ = hoop.z - 0.4;
  const hoopGroup = new Group();
  const pole = new Mesh(new CylinderGeometry(0.1, 0.12, 3.9, 12), new MeshStandardMaterial({ color: "#1f2429", metalness: 0.6, roughness: 0.4 }));
  pole.position.set(hoop.x, 1.95, boardZ - 1.0);
  const armMesh = new Mesh(new BoxGeometry(0.12, 0.12, 1.0), pole.material);
  armMesh.position.set(hoop.x, 3.4, boardZ - 0.5);
  const board = new Mesh(new BoxGeometry(1.8, 1.05, 0.05), new MeshStandardMaterial({ color: "#e8f2f8", roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.6 }));
  board.position.set(hoop.x, 3.42, boardZ);
  const square = new Mesh(new BoxGeometry(0.6, 0.45, 0.06), new MeshStandardMaterial({ color: "#d94a2a", transparent: true, opacity: 0.9 }));
  square.position.set(hoop.x, 3.32, boardZ + 0.005);
  const rim = new Mesh(new TorusGeometry(0.23, 0.02, 8, 40), new MeshStandardMaterial({ color: "#e0532a", metalness: 0.5, roughness: 0.35 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.copy(hoop);
  const hoopNet = new Mesh(new LatheGeometry([new Vector2(0.23, 0), new Vector2(0.18, -0.22), new Vector2(0.14, -0.42)], 16, 0, Math.PI * 2), materials.net);
  hoopNet.position.copy(hoop);
  hoopGroup.add(pole, armMesh, board, square, rim, hoopNet);
  hoopGroup.traverse((o) => { if (o instanceof Mesh) o.castShadow = true; });
  group.add(hoopGroup);
  colliders.push({ ...rect(hoop.x, boardZ - 1.0, 0.4, 0.4), height: 3.9 });
  const rimPoints = Array.from({ length: 18 }, (_, i) => new Vector3(hoop.x + Math.cos((i / 18) * Math.PI * 2) * 0.23, hoop.y, hoop.z + Math.sin((i / 18) * Math.PI * 2) * 0.23));
  const basketballWalls: Box[] = [...courtFence.walls, boxOf(hoop.x - 0.9, 2.9, boardZ - 0.03, hoop.x + 0.9, 3.95, boardZ + 0.03)];
  const basketball: Ball = {
    mesh: new Mesh(new SphereGeometry(0.12, 32, 16), new MeshStandardMaterial({ map: ballTexture("basketball"), roughness: 0.7 })),
    p: new Vector3(court.x, FLOOR + 0.12, court.z + 2), v: new Vector3(), r: 0.12, bounce: 0.78, roll: 0.9, held: false,
  };
  basketball.mesh.castShadow = true;
  group.add(basketball.mesh);
  const basketScore = { points: 0, made: 0, attempts: 0, streak: 0 };
  let shot: { from: number; counted: boolean } | null = null;
  let dribble = 0;
  let pickupLock = 0;

  // ───────────── Bowling ─────────────
  const laneMid = lane.z;
  const laneLength = lane.endX - lane.startX;
  surface(canvasMap(1024, 64, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, "#c89a63"); grad.addColorStop(1, "#d8ad75");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1024, 64);
    ctx.strokeStyle = "rgba(90,55,25,0.35)"; ctx.lineWidth = 1;
    for (let y = 0; y < 64; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke(); }
    const fx = ((lane.foulX - lane.startX) / laneLength) * 1024;
    ctx.fillStyle = "#1c1c1c"; ctx.fillRect(fx, 0, 4, 64);
    ctx.fillStyle = "#3a2516";
    for (let i = 0; i < 7; i++) {
      const x = fx + 150, y = 8 + i * 8;
      ctx.beginPath(); ctx.moveTo(x + Math.abs(i - 3) * 14, y); ctx.lineTo(x + Math.abs(i - 3) * 14 + 22, y + 3); ctx.lineTo(x + Math.abs(i - 3) * 14, y + 6); ctx.fill();
    }
  }), laneLength, lane.width, (lane.startX + lane.endX) / 2, laneMid, 0.09, 0.18);
  const gutterMat = new MeshStandardMaterial({ color: "#5d6670", roughness: 0.3, metalness: 0.6 });
  for (const side of [-1, 1]) {
    const gutter = new Mesh(new BoxGeometry(lane.endX - lane.foulX, 0.04, 0.3), gutterMat);
    gutter.position.set((lane.foulX + lane.endX) / 2, 0.04, laneMid + side * (lane.width / 2 + 0.15));
    group.add(gutter);
    const kick = new Mesh(new BoxGeometry(10, 0.9, 0.1), new MeshStandardMaterial({ color: "#2c3440", roughness: 0.5 }));
    kick.position.set(lane.endX - 5, 0.45, laneMid + side * (lane.width / 2 + 0.36));
    kick.castShadow = true;
    group.add(kick);
  }
  const pitBack = new Mesh(new BoxGeometry(0.2, 1.6, lane.width + 1), new MeshStandardMaterial({ color: "#161a20", roughness: 0.9 }));
  pitBack.position.set(lane.endX + 0.1, 0.8, laneMid);
  const hood = new Mesh(new BoxGeometry(3.2, 0.5, lane.width + 1.2), new MeshStandardMaterial({ color: "#20262e", roughness: 0.5, emissive: new Color("#3fd0ee"), emissiveIntensity: 0.4 }));
  hood.position.set(lane.endX - 1.6, 2.1, laneMid);
  group.add(pitBack, hood);
  // Players cannot walk onto the lane beyond the foul line.
  colliders.push({ minX: lane.foulX + 0.4, maxX: lane.endX + 0.4, minZ: laneMid - lane.width / 2 - 0.45, maxZ: laneMid + lane.width / 2 + 0.45, height: 1.2 });
  const bowlingWalls: Box[] = [
    boxOf(lane.endX, 0, laneMid - 2, lane.endX + 0.3, 2, laneMid + 2),
    boxOf(lane.endX - 10, 0, laneMid - lane.width / 2 - 0.42, lane.endX, 1, laneMid - lane.width / 2 - 0.3),
    boxOf(lane.endX - 10, 0, laneMid + lane.width / 2 + 0.3, lane.endX, 1, laneMid + lane.width / 2 + 0.42),
  ];
  const pinProfile = [
    [0, 0], [0.07, 0], [0.09, 0.08], [0.11, 0.2], [0.1, 0.32], [0.06, 0.44], [0.045, 0.5], [0.055, 0.58], [0.05, 0.66], [0, 0.69],
  ].map(([x, y]) => new Vector2(x, y));
  const pinGeometry = new LatheGeometry(pinProfile, 18);
  const pinMaterial = new MeshStandardMaterial({ color: "#f6f4ef", roughness: 0.25 });
  const stripe = new Mesh(new CylinderGeometry(0.052, 0.052, 0.04, 18), new MeshStandardMaterial({ color: "#c0262c" }));
  stripe.position.y = 0.52;
  const spacing = 0.55;
  const pinSpots: Vector2[] = [];
  for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++) pinSpots.push(new Vector2(lane.headPinX + row * spacing * 0.866, laneMid + (k - row / 2) * spacing));
  const pins = pinSpots.map((spot) => {
    const mesh = new Mesh(pinGeometry, pinMaterial);
    mesh.add(stripe.clone());
    mesh.castShadow = true;
    group.add(mesh);
    return { mesh, home: spot, x: spot.x, z: spot.y, vx: 0, vz: 0, tilt: 0, tiltSpeed: 0, dir: 0, down: false, removed: false };
  });
  const bowlingBall: Ball = {
    mesh: new Mesh(new SphereGeometry(0.2, 32, 16), new MeshStandardMaterial({ map: ballTexture("bowling"), roughness: 0.08, metalness: 0.2 })),
    p: new Vector3(lane.startX + 1.5, FLOOR + 0.2, laneMid + lane.width / 2 + 1.1), v: new Vector3(), r: 0.2, bounce: 0.1, roll: 0.05, held: false,
  };
  bowlingBall.mesh.castShadow = true;
  group.add(bowlingBall.mesh);
  const rack = new Mesh(new BoxGeometry(1.2, 0.7, 0.6), new MeshStandardMaterial({ color: "#2a313a", roughness: 0.4 }));
  rack.position.set(lane.startX + 1.5, 0.35, laneMid + lane.width / 2 + 1.1);
  group.add(rack);
  colliders.push({ ...rect(rack.position.x, rack.position.z, 1.2, 0.6), height: 0.7 });
  bowlingBall.p.set(rack.position.x, 0.92, rack.position.z);
  const aimLine = new Mesh(new PlaneGeometry(1, 0.05).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#3fd0ee", transparent: true, opacity: 0.8 }));
  aimLine.visible = false;
  group.add(aimLine);
  const bowling = { frame: 1, roll: 1, firstRoll: 0, total: 0, best: 0, last: "", state: "ready" as "ready" | "rolling" | "settling", settle: 0, gutter: false };

  const resetPins = (all: boolean) => {
    for (const pin of pins) {
      if (!all && pin.down) { pin.removed = true; pin.mesh.visible = false; continue; }
      if (all) { pin.removed = false; pin.mesh.visible = true; }
      pin.x = pin.home.x; pin.z = pin.home.y; pin.vx = pin.vz = 0; pin.tilt = pin.tiltSpeed = 0; pin.down = false;
    }
  };
  const returnBall = () => {
    bowlingBall.held = false;
    bowlingBall.v.set(0, 0, 0);
    bowlingBall.p.set(rack.position.x, 0.92, rack.position.z);
    bowling.gutter = false;
    bowling.state = "ready";
  };

  // ───────────── Sky Course ─────────────
  const platformMaterials = ["#e9eef2", "#dfe7ec"].map((c) => new MeshStandardMaterial({ color: c, roughness: 0.6 }));
  const edge = new MeshStandardMaterial({ color: "#3fd0ee", emissive: new Color("#3fd0ee"), emissiveIntensity: 0.8 });
  parkour.forEach((p, i) => {
    const w = p.maxX - p.minX, d = p.maxZ - p.minZ;
    const block = new Mesh(new BoxGeometry(w, p.top, d), platformMaterials[i % 2]);
    block.position.set((p.minX + p.maxX) / 2, p.top / 2, (p.minZ + p.maxZ) / 2);
    block.castShadow = block.receiveShadow = true;
    const rim2 = new Mesh(new BoxGeometry(w + 0.04, 0.06, d + 0.04), i === parkour.length - 1 ? new MeshStandardMaterial({ color: "#ffcf7a", emissive: new Color("#ffb347"), emissiveIntensity: 1 }) : edge);
    rim2.position.set(block.position.x, p.top - 0.03, block.position.z);
    group.add(block, rim2);
  });
  const startPad = new Mesh(new RingGeometry(1.1, 1.6, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#7cf0a0", transparent: true, opacity: 0.85 }));
  startPad.position.set((parkourStart.minX + parkourStart.maxX) / 2, 0.09, (parkourStart.minZ + parkourStart.maxZ) / 2);
  group.add(startPad);
  const flagPole = new Mesh(new CylinderGeometry(0.05, 0.05, 3, 8), materials.post);
  const fx = (parkourFinish.minX + parkourFinish.maxX) / 2, fz = (parkourFinish.minZ + parkourFinish.maxZ) / 2;
  flagPole.position.set(fx + 1.4, parkourFinish.top + 1.5, fz + 1.4);
  const flag = new Mesh(new PlaneGeometry(1.2, 0.75), new MeshStandardMaterial({ color: "#ffcf7a", emissive: new Color("#ffaa33"), emissiveIntensity: 0.6, side: DoubleSide }));
  flag.position.set(fx + 2.0, parkourFinish.top + 2.6, fz + 1.4);
  group.add(flagPole, flag);
  const course = { running: false, time: 0, best: 0, last: 0, armed: false, climbed: false };

  // ───────────── Shared state ─────────────
  let charge = 0;
  let charging = false;
  let message: { text: string; until: number } | null = null;
  let clock = 0;
  const say = (text: string, seconds = 2.6) => { message = { text, until: clock + seconds }; };
  const zoneOf = (x: number, z: number) => games.find((g) => inside(g.zone, x, z, 1.5))?.id ?? null;

  function release(player: PlayerState, id: GameId, power: number) {
    const fx2 = Math.sin(player.heading), fz2 = -Math.cos(player.heading);
    if (id === "football") {
      const dx = football.p.x - player.x, dz = football.p.z - player.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 2.4 || football.p.y > 1.2) { say("Get closer to the ball to kick it"); return; }
      football.v.set(fx2 * (6 + 17 * power), 0.8 + 5.2 * power * power, fz2 * (6 + 17 * power));
      football.p.y = Math.max(football.p.y, FLOOR + football.r + 0.02);
      footballScore.shots++;
    } else if (id === "basketball") {
      if (!basketball.held) { say("Walk over the ball to pick it up"); return; }
      const start = new Vector3(player.x + fx2 * 0.3, player.y + 2.15, player.z + fz2 * 0.3);
      const dx = hoop.x - start.x, dz = hoop.z - start.z;
      const distance = Math.hypot(dx, dz);
      const facing = Math.acos(Math.max(-1, Math.min(1, (dx * fx2 + dz * fz2) / Math.max(distance, 0.01))));
      const angleUp = (52 * Math.PI) / 180;
      const rise = hoop.y - start.y;
      const denominator = 2 * Math.cos(angleUp) ** 2 * (distance * Math.tan(angleUp) - rise);
      const ideal = denominator > 0 ? Math.sqrt((GRAVITY * distance * distance) / denominator) : 8;
      // Releasing inside the green zone is a clean shot; outside it, the error grows with distance from it.
      const error = power < 0.44 ? power - 0.44 : power > 0.56 ? power - 0.56 : 0;
      const speed = ideal * (1 + error * 0.42);
      const yaw = facing < 1.3 ? Math.atan2(dx, dz) : Math.atan2(fx2, fz2);
      basketball.held = false;
      basketball.p.copy(start);
      basketball.v.set(Math.sin(yaw) * speed * Math.cos(angleUp), speed * Math.sin(angleUp), Math.cos(yaw) * speed * Math.cos(angleUp));
      shot = { from: distance, counted: false };
      basketScore.attempts++;
      pickupLock = clock + 0.8;
    } else if (id === "bowling") {
      if (!bowlingBall.held) { say("Pick up a ball from the rack first"); return; }
      if (player.x > lane.foulX + 0.2 || Math.abs(player.z - laneMid) > 1.4) { say("Step up to the foul line to bowl"); return; }
      const aim = Math.max(-0.09, Math.min(0.09, Math.atan2(fz2, fx2)));
      const speed = 5.5 + 8.5 * power;
      bowlingBall.held = false;
      bowlingBall.p.set(lane.foulX - 0.1, 0.09 + bowlingBall.r, Math.max(laneMid - 0.8, Math.min(laneMid + 0.8, player.z)));
      bowlingBall.v.set(Math.cos(aim) * speed, 0, Math.sin(aim) * speed);
      bowling.state = "rolling";
      bowling.settle = 0;
    }
  }

  function stepFootball(dt: number, player: PlayerState, inGame: boolean) {
    // Keeper tracks the ball, limited by reaction speed.
    const target = Math.max(pitch.x - goals[0].half + 0.5, Math.min(pitch.x + goals[0].half - 0.5, football.p.x));
    const want = Math.max(-2.7, Math.min(2.7, (target - keeperState.x) * 2.4));
    keeperState.speed += (want - keeperState.speed) * Math.min(1, dt * 6);
    keeperState.x += keeperState.speed * dt;
    keeper.group.position.set(keeperState.x, FLOOR, keeperLine);
    keeper.group.rotation.y = Math.PI;
    keeper.animate(dt, Math.abs(keeperState.speed) * 0.8, false);
    Object.assign(keeperCollider, { minX: keeperState.x - 0.35, maxX: keeperState.x + 0.35, minZ: keeperLine - 0.25, maxZ: keeperLine + 0.25 });
    const keeperBox = boxOf(keeperState.x - 0.42, 0, keeperLine - 0.3, keeperState.x + 0.42, 1.95, keeperLine + 0.3);
    for (let s = 0; s < 4; s++) {
      stepBall(football, dt / 4, footballWalls);
      for (const g of goals) for (const sx of [-1, 1]) collidePost(football, g.gx + sx * g.half, g.lineZ, 0.07, pitch.goalHeight);
      if (collideBox(football, keeperBox) && football.v.z > 0) {
        footballScore.saves++;
        say("Saved by the keeper!");
      }
      if (inGame) collidePlayer(football, player);
    }
    rollMesh(football, dt);
    if (footballReset && clock > footballReset) {
      footballReset = 0;
      football.p.set(pitch.x, FLOOR + football.r, pitch.z);
      football.v.set(0, 0, 0);
    }
    if (!footballReset) {
      for (const g of goals) {
        const crossed = g.end < 0 ? football.p.z < g.lineZ - football.r : football.p.z > g.lineZ + football.r;
        if (crossed && Math.abs(football.p.x - g.gx) < g.half && football.p.y < pitch.goalHeight) {
          footballScore.goals++;
          say(g.end < 0 ? "GOAL! You beat the keeper!" : "GOAL!", 3);
          confetti.burst(g.gx, 2.2, g.lineZ);
          footballReset = clock + 2.5;
        }
      }
      if (!inside({ minX: pitchRect.minX - 3, maxX: pitchRect.maxX + 3, minZ: pitchRect.minZ - 4, maxZ: pitchRect.maxZ + 4 }, football.p.x, football.p.z)) footballReset = clock + 1.5;
    }
  }

  function stepBasketball(dt: number, player: PlayerState, inGame: boolean) {
    if (basketball.held) {
      const moving = Math.hypot(player.vx, player.vz);
      dribble += dt * (moving > 0.3 ? 9 : 0);
      const fx2 = Math.sin(player.heading), fz2 = -Math.cos(player.heading);
      const bounce = moving > 0.3 ? Math.abs(Math.sin(dribble)) * 0.75 : 0.75;
      basketball.p.set(player.x + fx2 * 0.42 + Math.cos(player.heading) * 0.22, player.y + FLOOR + 0.12 + bounce, player.z + fz2 * 0.42 + Math.sin(player.heading) * 0.22);
      basketball.v.set(0, 0, 0);
      basketball.mesh.position.copy(basketball.p);
      return;
    }
    for (let s = 0; s < 6; s++) {
      const before = basketball.p.y;
      stepBall(basketball, dt / 6, basketballWalls);
      for (const point of rimPoints) collidePoint(basketball, point, 0.02, 0.55);
      collidePost(basketball, hoop.x, boardZ - 1.0, 0.12, 3.9);
      if (shot && !shot.counted && before > hoop.y && basketball.p.y <= hoop.y && Math.hypot(basketball.p.x - hoop.x, basketball.p.z - hoop.z) < 0.2) {
        shot.counted = true;
        const points = shot.from > 6 ? 3 : 2;
        basketScore.points += points;
        basketScore.made++;
        basketScore.streak++;
        say(basketScore.streak >= 3 ? `On fire! ${basketScore.streak} in a row (+${points})` : `Swish! +${points}`, 2.4);
        confetti.burst(hoop.x, hoop.y, hoop.z);
      }
      if (inGame) collidePlayer(basketball, player, 0.7);
    }
    rollMesh(basketball, dt);
    if (shot && !shot.counted && basketball.p.y < 0.5 && clock > pickupLock + 0.6) {
      basketScore.streak = 0;
      shot = null;
    }
    if (!inside({ minX: courtRect.minX - 2, maxX: courtRect.maxX + 2, minZ: courtRect.minZ - 2, maxZ: courtRect.maxZ + 3 }, basketball.p.x, basketball.p.z)) {
      basketball.p.set(court.x, FLOOR + 0.5, court.z + 3);
      basketball.v.set(0, 0, 0);
    }
    if (inGame && clock > pickupLock && basketball.p.y < 1.4 && Math.hypot(basketball.p.x - player.x, basketball.p.z - player.z) < 0.75) {
      basketball.held = true;
      shot = null;
    }
  }

  function stepBowling(dt: number, player: PlayerState, inGame: boolean) {
    const nearRack = Math.hypot(player.x - rack.position.x, player.z - rack.position.z) < 1.6;
    if (bowling.state === "ready" && !bowlingBall.held && inGame && nearRack) bowlingBall.held = true;
    if (bowlingBall.held) {
      const fx2 = Math.sin(player.heading), fz2 = -Math.cos(player.heading);
      bowlingBall.p.set(player.x + fx2 * 0.35 + Math.cos(player.heading) * 0.25, player.y + 0.85, player.z + fz2 * 0.35 + Math.sin(player.heading) * 0.25);
      bowlingBall.mesh.position.copy(bowlingBall.p);
      const ready = player.x <= lane.foulX + 0.2 && Math.abs(player.z - laneMid) < 1.4;
      aimLine.visible = ready;
      if (ready) {
        const aim = Math.max(-0.09, Math.min(0.09, Math.atan2(fz2, fx2)));
        const length = 14;
        const startZ = Math.max(laneMid - 0.8, Math.min(laneMid + 0.8, player.z));
        aimLine.scale.set(length, 1, 1);
        aimLine.position.set(lane.foulX + Math.cos(aim) * length / 2, 0.1, startZ + Math.sin(aim) * length / 2);
        aimLine.rotation.y = -aim;
      }
    } else aimLine.visible = false;

    if (bowling.state !== "ready" && !bowlingBall.held) {
      const ball = bowlingBall;
      for (let s = 0; s < 6; s++) {
        const h = dt / 6;
        const offset = ball.p.z - laneMid;
        if (!bowling.gutter && ball.p.x > lane.foulX && Math.abs(offset) > lane.width / 2) bowling.gutter = true;
        if (bowling.gutter && ball.p.x < lane.headPinX - 0.3) {
          ball.p.z = laneMid + Math.sign(offset || 1) * (lane.width / 2 + 0.15);
          ball.v.z = 0;
          stepBall(ball, h, bowlingWalls, 0.06);
        } else stepBall(ball, h, bowlingWalls, 0.09);
        for (const pin of pins) {
          if (pin.removed) continue;
          const dx = pin.x - ball.p.x, dz = pin.z - ball.p.z;
          const d = Math.hypot(dx, dz);
          if (d < ball.r + 0.1 && d > 1e-4) {
            const nx = dx / d, nz = dz / d;
            const speed = Math.hypot(ball.v.x, ball.v.z);
            pin.x = ball.p.x + nx * (ball.r + 0.1);
            pin.z = ball.p.z + nz * (ball.r + 0.1);
            pin.vx += nx * speed * 0.85 + ball.v.x * 0.25 + (Math.random() - 0.5) * 0.6;
            pin.vz += nz * speed * 0.85 + ball.v.z * 0.15 + (Math.random() - 0.5) * 0.6;
            ball.v.x *= 0.9;
            ball.v.z -= nz * speed * 0.08;
          }
        }
      }
      rollMesh(ball, dt);
    }

    // Pins: slide, collide with each other, topple when struck hard enough.
    for (const pin of pins) {
      if (pin.removed) continue;
      pin.x += pin.vx * dt;
      pin.z += pin.vz * dt;
      const friction = Math.exp(-(pin.down ? 2.6 : 1.4) * dt);
      pin.vx *= friction;
      pin.vz *= friction;
      const speed = Math.hypot(pin.vx, pin.vz);
      if (!pin.down && (speed > 0.45 || pin.tilt > 0)) {
        if (pin.tiltSpeed === 0) pin.dir = Math.atan2(pin.vz, pin.vx);
        pin.tiltSpeed += (2.5 + speed * 3) * dt;
        pin.tilt = Math.min(Math.PI / 2, pin.tilt + pin.tiltSpeed * dt * 3);
        if (pin.tilt >= Math.PI / 2 - 0.01) pin.down = true;
      }
      if (pin.x > lane.endX || Math.abs(pin.z - laneMid) > lane.width / 2 + 0.1) {
        pin.down = true;
        pin.tilt = Math.PI / 2;
        pin.x = Math.min(pin.x, lane.endX - 0.1);
        pin.z = Math.max(laneMid - lane.width / 2 - 0.3, Math.min(laneMid + lane.width / 2 + 0.3, pin.z));
      }
    }
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
      const a = pins[i], b = pins[j];
      if (a.removed || b.removed) continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const reach = a.down || b.down ? 0.3 : 0.2;
      if (d < reach && d > 1e-4) {
        const nx = dx / d, nz = dz / d;
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (rel > 0) {
          a.vx -= rel * nx * 0.9; a.vz -= rel * nz * 0.9;
          b.vx += rel * nx * 0.9; b.vz += rel * nz * 0.9;
        }
        const push = (reach - d) / 2;
        a.x -= nx * push; a.z -= nz * push;
        b.x += nx * push; b.z += nz * push;
      }
    }
    for (const pin of pins) {
      pin.mesh.position.set(pin.x, 0.1, pin.z);
      pin.mesh.rotation.set(0, 0, 0);
      pin.mesh.rotateOnWorldAxis(new Vector3(-Math.sin(pin.dir), 0, Math.cos(pin.dir)), -pin.tilt);
      if (pin.tilt > 0.5) pin.mesh.position.y = 0.1 + Math.sin(pin.tilt) * 0.08;
    }

    if (bowling.state === "rolling" && (bowlingBall.p.x > lane.endX - 0.4 || Math.hypot(bowlingBall.v.x, bowlingBall.v.z) < 0.15)) {
      bowling.state = "settling";
      bowling.settle = clock + 2.2;
    }
    if (bowling.state === "settling" && clock > bowling.settle) {
      const standingBefore = pins.filter((p) => !p.removed).length;
      const down = pins.filter((p) => !p.removed && p.down).length;
      if (bowling.roll === 1) {
        if (down === 10) {
          bowling.total += 10; bowling.last = "STRIKE!"; say("STRIKE! 🎳", 3); confetti.burst(lane.headPinX + 0.8, 1.5, laneMid);
          bowling.frame++; resetPins(true);
        } else {
          bowling.firstRoll = down; bowling.roll = 2; bowling.last = `${down} down`; say(bowling.gutter ? "Gutter ball" : `${down} pin${down === 1 ? "" : "s"} down`);
          resetPins(false);
        }
      } else {
        const second = down;
        const frame = bowling.firstRoll + second;
        bowling.total += frame;
        if (frame === 10 && standingBefore > 0) { bowling.last = "SPARE!"; say("SPARE!", 3); confetti.burst(lane.headPinX + 0.8, 1.5, laneMid); }
        else { bowling.last = `${frame} this frame`; say(`${frame} pins this frame`); }
        bowling.roll = 1; bowling.frame++; resetPins(true);
      }
      if (bowling.frame > 10) {
        bowling.best = Math.max(bowling.best, bowling.total);
        say(`Game over: ${bowling.total} pins`, 4);
        bowling.frame = 1; bowling.total = 0;
      }
      returnBall();
    }
  }

  function stepCourse(dt: number, player: PlayerState) {
    const onStart = inside(parkourStart, player.x, player.z) && player.y < 0.4;
    if (onStart && !course.running) {
      if (!course.armed) say("Ready… leave the pad to start the clock", 2);
      course.armed = true;
      course.time = 0;
    }
    if (course.armed && !onStart && !course.running) {
      course.running = true;
      course.armed = false;
      course.climbed = false;
    }
    if (course.running) {
      course.time += dt;
      if (player.y > 0.45) course.climbed = true;
      const onFinish = inside(parkourFinish, player.x, player.z) && player.y > parkourFinish.top - 0.15;
      if (onFinish) {
        course.running = false;
        course.last = course.time;
        const record = !course.best || course.time < course.best;
        if (record) course.best = course.time;
        say(record ? `New record! ${course.time.toFixed(2)} s` : `Finished in ${course.time.toFixed(2)} s`, 3.5);
        confetti.burst(fx, parkourFinish.top + 1.5, fz);
      } else if (course.climbed && player.grounded && player.y < 0.3) {
        course.running = false;
        say("You fell — back to the start pad to try again", 2.6);
      } else if (!course.climbed && course.time > 6) {
        course.running = false;
      }
    }
    flag.rotation.y = Math.sin(clock * 2) * 0.25;
  }

  return {
    group,
    colliders,
    /** Platform tops act as floor so the player can land on them. */
    floorAt(x: number, z: number) {
      let top = FLOOR;
      for (const p of parkour) if (inside(p, x, z)) top = Math.max(top, p.top);
      return top;
    },
    cameraSolids: parkour.map((p) => ({ minX: p.minX, maxX: p.maxX, minZ: p.minZ, maxZ: p.maxZ, height: p.top })) as Collider[],
    zoneOf,
    /** Ball and pin positions, for automated checks. */
    debug() {
      return {
        football: football.p.toArray(),
        basketball: basketball.p.toArray(),
        bowling: bowlingBall.p.toArray(),
        pinsDown: pins.filter((p) => p.down).length,
        course: { ...course },
      };
    },
    update(dt: number, player: PlayerState, action: boolean, frozen: boolean): GameHud | null {
      const step = frozen ? 0 : Math.min(dt, 0.05);
      clock += step;
      const active = zoneOf(player.x, player.z);
      if (action && !charging && active && active !== "parkour") { charging = true; charge = 0; }
      if (charging) {
        charge = Math.min(1, charge + step / 0.95);
        if (!action || !active) {
          if (active) release(player, active, charge);
          charging = false;
          charge = 0;
        }
      }
      if (step > 0) {
        stepFootball(step, player, active === "football");
        stepBasketball(step, player, active === "basketball");
        stepBowling(step, player, active === "bowling");
        stepCourse(step, player);
        confetti.update(step);
      }
      if (active !== "basketball" && basketball.held) {
        basketball.held = false;
        basketball.p.set(court.x, FLOOR + 0.5, court.z + 3);
      }
      if (active !== "bowling" && bowlingBall.held) returnBall();
      if (!active) return null;
      const info = games.find((g) => g.id === active)!;
      const text = message && clock < message.until ? message.text : null;
      const stats =
        active === "football" ? [{ label: "Goals", value: String(footballScore.goals) }, { label: "Shots", value: String(footballScore.shots) }, { label: "Saves", value: String(footballScore.saves) }]
        : active === "basketball" ? [{ label: "Points", value: String(basketScore.points) }, { label: "Made", value: `${basketScore.made}/${basketScore.attempts}` }, { label: "Streak", value: String(basketScore.streak) }]
        : active === "bowling" ? [{ label: "Frame", value: `${bowling.frame}/10` }, { label: "Roll", value: String(bowling.roll) }, { label: "Total", value: String(bowling.total) }, { label: "Best", value: String(bowling.best) }]
        : [{ label: "Time", value: course.running ? course.time.toFixed(1) + " s" : course.last ? course.last.toFixed(2) + " s" : "—" }, { label: "Best", value: course.best ? course.best.toFixed(2) + " s" : "—" }];
      return {
        id: active,
        name: info.name,
        how: info.how,
        stats,
        charge: charging ? charge : null,
        sweet: active === "basketball" ? [0.44, 0.56] : null,
        message: text,
      };
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh || object instanceof InstancedMesh || object instanceof Points) {
          object.geometry.dispose();
          const m = object.material as Material;
          (m as MeshBasicMaterial).map?.dispose();
          m.dispose();
        }
      });
    },
  };
}
