import {
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { createAvatar } from "@/features/world/exploration-avatar";
import type { Collider, Point } from "@/features/world/exploration-motion";
import type { GameHud } from "./games";
import { beach, beachHeight, inside, rect, shoreZ, volley, waterLevel } from "./layout";
import { seeded } from "./textures";

export type Seat = { x: number; z: number; y: number; heading: number; pose?: "seated" };
export type BeachSpot = { id: string; kind: "castle"; x: number; z: number; radius: number; label: string; sub: string };

const waterlineZ = shoreZ + 0.6 + (0.06 - waterLevel) / 0.045;
export const beachFloor = (x: number, z: number) => (inside(beach, x, z) && z >= shoreZ ? beachHeight(z) : null);

function sandTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);
  const random = seeded(808);
  for (let i = 0; i < 9000; i++) {
    const v = 200 + Math.floor(random() * 55);
    ctx.fillStyle = `rgba(${v},${v - 12},${v - 40},${0.25 + random() * 0.4})`;
    ctx.fillRect(random() * 256, random() * 256, 1 + random() * 1.5, 1 + random() * 1.5);
  }
  const map = new CanvasTexture(canvas);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(18, 6);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function foamTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const random = seeded(3);
  for (let i = 0; i < 260; i++) {
    const x = random() * 512, y = 16 + random() * 32, r = 4 + random() * 12;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const map = new CanvasTexture(canvas);
  map.wrapS = RepeatWrapping;
  map.repeat.set(10, 1);
  return map;
}

export function createBeach() {
  const group = new Group();
  group.name = "Sunset Beach";
  const colliders: Collider[] = [];
  const random = seeded(1212);
  const shadowed = (o: Object3D) => { o.traverse((c) => { if (c instanceof Mesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };

  // ───── Sand, sloping into the bay, wet and darker near the water ─────
  const width = beach.maxX - beach.minX, depth = beach.maxZ - beach.minZ;
  const sandGeometry = new PlaneGeometry(width, depth, Math.round(width), Math.round(depth * 2)).rotateX(-Math.PI / 2);
  const pos = sandGeometry.attributes.position;
  const colors: number[] = [];
  const dry = new Color("#ead7ab"), wet = new Color("#b69a6e");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (beach.minX + beach.maxX) / 2;
    const z = pos.getZ(i) + (beach.minZ + beach.maxZ) / 2;
    const ripple = z < waterlineZ - 1 ? Math.sin(x * 0.9 + z * 0.4) * 0.012 + Math.sin(x * 0.23 - z * 1.3) * 0.015 : 0;
    // Feather the edges down so the sand meets the seawall cleanly.
    pos.setY(i, beachHeight(z) + ripple);
    const c = dry.clone().lerp(wet, Math.min(1, Math.max(0, (z - (waterlineZ - 2.5)) / 2.5)));
    colors.push(c.r, c.g, c.b);
  }
  sandGeometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  sandGeometry.computeVertexNormals();
  const sandMap = sandTexture();
  const sand = new Mesh(sandGeometry, new MeshStandardMaterial({ map: sandMap, vertexColors: true, roughness: 0.95 }));
  sand.position.set((beach.minX + beach.maxX) / 2, 0, (beach.minZ + beach.maxZ) / 2);
  sand.receiveShadow = true;
  group.add(sand);

  // Surf: two foam bands that wash in and out.
  const foamMap = foamTexture();
  const foams = [0, 1].map((i) => {
    const m = new MeshBasicMaterial({ map: foamMap.clone(), transparent: true, opacity: 0.7, depthWrite: false });
    m.map!.needsUpdate = true;
    const mesh = new Mesh(new PlaneGeometry(width - 2, 1.6).rotateX(-Math.PI / 2), m);
    mesh.position.set((beach.minX + beach.maxX) / 2, waterLevel + 0.02 + i * 0.005, waterlineZ);
    mesh.renderOrder = 3;
    group.add(mesh);
    return mesh;
  });

  // Rocky groynes at both ends.
  const rock = new MeshStandardMaterial({ color: "#7d7a74", roughness: 0.95, flatShading: true });
  for (const x of [beach.minX + 1, beach.maxX - 1]) {
    for (let z = shoreZ + 0.5; z < 96; z += 1.6) {
      const r = 0.7 + random() * 0.9;
      const stone = new Mesh(new IcosahedronGeometry(r, 0), rock);
      stone.position.set(x + (random() - 0.5) * 1.4, beachHeight(z) + r * 0.3, z);
      stone.rotation.set(random() * 3, random() * 3, random() * 3);
      group.add(shadowed(stone));
    }
  }

  // ───── Umbrellas, towels and loungers ─────
  const stripeA = [new MeshStandardMaterial({ color: "#ff6b5a", roughness: 0.8, side: DoubleSide }), new MeshStandardMaterial({ color: "#2f8fd8", roughness: 0.8, side: DoubleSide }), new MeshStandardMaterial({ color: "#ffcf4a", roughness: 0.8, side: DoubleSide }), new MeshStandardMaterial({ color: "#2db38a", roughness: 0.8, side: DoubleSide })];
  const white = new MeshStandardMaterial({ color: "#f6f3ec", roughness: 0.7, side: DoubleSide });
  const woodMat = new MeshStandardMaterial({ color: "#b8875a", roughness: 0.75 });
  const poleMat = new MeshStandardMaterial({ color: "#d9d6cf", roughness: 0.4, metalness: 0.4 });
  const seats: Seat[] = [];
  const umbrellaSpots = [
    { x: -113, z: 82.8 }, { x: -108, z: 85.6 }, { x: -90, z: 85.4 }, { x: -80.5, z: 83.4 }, { x: -76.5, z: 86.4 }, { x: -50, z: 83.4 },
  ];
  umbrellaSpots.forEach((spot, i) => {
    const g = new Group();
    g.position.set(spot.x, beachHeight(spot.z), spot.z);
    const pole = new Mesh(new CylinderGeometry(0.035, 0.035, 2.5, 8), poleMat);
    pole.position.y = 1.25;
    pole.rotation.z = 0.08;
    g.add(pole);
    // Striped canopy: alternating segments.
    for (let k = 0; k < 8; k++) {
      const seg = new Mesh(new ConeGeometry(1.5, 0.5, 2, 1, true, (k / 8) * Math.PI * 2, Math.PI / 4), k % 2 ? white : stripeA[i % stripeA.length]);
      seg.position.y = 2.45;
      g.add(seg);
    }
    group.add(shadowed(g));
    colliders.push({ ...rect(spot.x, spot.z, 0.2, 0.2), height: 2.5 });
    // Two loungers facing the sea.
    for (const side of [-1, 1]) {
      const lx = spot.x + side * 0.95, lz = spot.z + 0.6;
      const lounger = new Group();
      lounger.position.set(lx, beachHeight(lz), lz);
      const bed = new Mesh(new BoxGeometry(0.62, 0.07, 1.9), white);
      bed.position.set(0, 0.32, 0.1);
      const back = new Mesh(new BoxGeometry(0.62, 0.07, 0.8), white);
      back.position.set(0, 0.55, -0.88);
      back.rotation.x = 0.9;
      const frame = new Mesh(new BoxGeometry(0.66, 0.28, 1.8), woodMat);
      frame.position.set(0, 0.14, 0.1);
      lounger.add(frame, bed, back);
      group.add(shadowed(lounger));
      colliders.push({ ...rect(lx, lz, 0.66, 1.9), height: 0.38 });
      seats.push({ x: lx, z: lz - 0.15, y: beachHeight(lz) + 0.38, heading: Math.PI });
    }
    // A towel on the sand in front.
    const towel = new Mesh(new PlaneGeometry(0.9, 1.8).rotateX(-Math.PI / 2), stripeA[(i + 1) % stripeA.length]);
    towel.position.set(spot.x + 2.4, beachHeight(spot.z + 1) + 0.02, spot.z + 1);
    towel.receiveShadow = true;
    group.add(towel);
  });

  // ───── Lifeguard tower ─────
  {
    const g = new Group();
    const x = -86, z = 82.5;
    g.position.set(x, beachHeight(z), z);
    const red = new MeshStandardMaterial({ color: "#d8322b", roughness: 0.6 });
    for (const [sx, sz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) {
      const leg = new Mesh(new BoxGeometry(0.14, 2.2, 0.14), woodMat);
      leg.position.set(sx, 1.1, sz);
      g.add(leg);
    }
    const floor = new Mesh(new BoxGeometry(2, 0.12, 2), woodMat);
    floor.position.y = 2.2;
    const hut = new Mesh(new BoxGeometry(1.8, 1.4, 1.8), red);
    hut.position.y = 2.95;
    const roof = new Mesh(new ConeGeometry(1.6, 0.7, 4), white);
    roof.position.y = 4;
    roof.rotation.y = Math.PI / 4;
    const flag = new Mesh(new PlaneGeometry(0.7, 0.45), red);
    flag.position.set(0.38, 4.9, 0);
    const mast = new Mesh(new CylinderGeometry(0.025, 0.025, 1.4, 6), poleMat);
    mast.position.y = 4.65;
    const ring = new Mesh(new TorusGeometry(0.32, 0.08, 8, 20), new MeshStandardMaterial({ color: "#ff7a2a", roughness: 0.6 }));
    ring.position.set(0, 2.9, 0.92);
    g.add(floor, hut, roof, mast, flag, ring);
    group.add(shadowed(g));
    colliders.push({ ...rect(x, z, 1.9, 1.9), height: 2.2 });
  }

  // ───── Beach bar ─────
  {
    const g = new Group();
    const x = -104.5, z = 80.8;
    g.position.set(x, 0.06, z);
    const counter = new Mesh(new BoxGeometry(4, 1.05, 1), woodMat);
    counter.position.set(0, 0.52, 0.6);
    const back = new Mesh(new BoxGeometry(4, 2.6, 0.2), woodMat);
    back.position.set(0, 1.3, -0.6);
    const roof = new Mesh(new BoxGeometry(4.6, 0.12, 2.2), stripeA[0]);
    roof.position.set(0, 2.75, 0);
    roof.rotation.x = 0.12;
    const sign = new Mesh(new BoxGeometry(2.4, 0.4, 0.05), stripeA[2]);
    sign.position.set(0, 2.3, -0.48);
    g.add(counter, back, roof, sign);
    for (const sx of [-1.4, 0, 1.4]) {
      const stool = new Mesh(new CylinderGeometry(0.2, 0.15, 0.75, 10), white);
      stool.position.set(sx, 0.37, 1.55);
      g.add(stool);
    }
    group.add(shadowed(g));
    colliders.push({ ...rect(x, z, 4, 2.2), height: 2.7 });
  }

  // Surfboards leaning on a rack.
  for (let i = 0; i < 4; i++) {
    const board = new Mesh(new SphereGeometry(1, 16, 8), stripeA[i]);
    board.scale.set(0.28, 1.1, 0.05);
    board.position.set(-99 + i * 0.7, 1.05, 80.2);
    board.rotation.x = -0.25;
    group.add(shadowed(board));
  }
  colliders.push({ ...rect(-98, 80.2, 3, 0.6), height: 2 });

  // ───── Volleyball court ─────
  const netX = volley.x;
  const court = { minX: netX - 8, maxX: netX + 8, minZ: volley.z - 4, maxZ: volley.z + 4 };
  {
    const rope = new MeshStandardMaterial({ color: "#2f6fd6", roughness: 0.7 });
    const lines: [number, number, number, number][] = [
      [court.minX, court.minZ, court.maxX, court.minZ], [court.minX, court.maxZ, court.maxX, court.maxZ],
      [court.minX, court.minZ, court.minX, court.maxZ], [court.maxX, court.minZ, court.maxX, court.maxZ],
    ];
    for (const [ax, az, bx, bz] of lines) {
      const length = Math.hypot(bx - ax, bz - az);
      const line = new Mesh(new BoxGeometry(ax === bx ? 0.06 : length, 0.02, ax === bx ? length : 0.06), rope);
      line.position.set((ax + bx) / 2, beachHeight((az + bz) / 2) + 0.02, (az + bz) / 2);
      group.add(line);
    }
    for (const z of [court.minZ - 0.6, court.maxZ + 0.6]) {
      const post = new Mesh(new CylinderGeometry(0.06, 0.06, 2.6, 10), poleMat);
      post.position.set(netX, beachHeight(z) + 1.3, z);
      group.add(shadowed(post));
      colliders.push({ ...rect(netX, z, 0.2, 0.2), height: 2.6 });
    }
    const netTex = document.createElement("canvas");
    netTex.width = netTex.height = 64;
    const nctx = netTex.getContext("2d")!;
    nctx.fillStyle = "rgba(20,20,20,0.18)";
    nctx.fillRect(0, 0, 64, 64);
    nctx.strokeStyle = "rgba(15,15,15,0.95)";
    nctx.lineWidth = 8;
    nctx.strokeRect(0, 0, 64, 64);
    const netMap = new CanvasTexture(netTex);
    netMap.wrapS = netMap.wrapT = RepeatWrapping;
    netMap.repeat.set(22, 2.5);
    const net = new Mesh(new PlaneGeometry(court.maxZ - court.minZ + 1.2, 0.9), new MeshBasicMaterial({ map: netMap, transparent: true, side: DoubleSide, depthWrite: false }));
    net.rotation.y = Math.PI / 2;
    net.position.set(netX, beachHeight(volley.z) + 2.0, volley.z);
    const tape = new Mesh(new BoxGeometry(0.04, 0.06, court.maxZ - court.minZ + 1.2), white);
    tape.position.set(netX, beachHeight(volley.z) + 2.43, volley.z);
    group.add(net, tape);
  }
  const ballMaterials = [new MeshStandardMaterial({ color: "#ffd23a", roughness: 0.55 }), new MeshStandardMaterial({ color: "#2f6fd6", roughness: 0.55 })];
  const ball = new Group();
  const ballCore = new Mesh(new SphereGeometry(0.21, 20, 14), white);
  const ballBand = new Mesh(new TorusGeometry(0.205, 0.03, 6, 24), ballMaterials[0]);
  const ballBand2 = new Mesh(new TorusGeometry(0.205, 0.03, 6, 24), ballMaterials[1]);
  ballBand2.rotation.y = Math.PI / 2;
  ball.add(ballCore, ballBand, ballBand2);
  group.add(shadowed(ball));
  const partner = createAvatar({ jacket: "#ff7a2a", jacketLight: "#ff9b55", seams: "#7a3410", backpack: false, seed: 4.2 });
  group.add(shadowed(partner.group));
  const b = { p: new Vector3(netX - 3, 0, volley.z), v: new Vector3(), live: false, owner: 0 as -1 | 0 | 1 };
  b.p.y = beachHeight(b.p.z) + 0.21;
  const mate = { x: netX + 4, z: volley.z, heading: -Math.PI / 2, tx: netX + 4, tz: volley.z, speed: 0, hitCooldown: 0 };
  const rally = { count: 0, best: 0, message: "", until: 0 };
  let clock = 0;
  let wasAction = false;

  /** Launch the ball from where it is to land (at contact height `ty`) on (tx, tz) after `time` seconds. */
  function launch(tx: number, tz: number, ty: number, time: number) {
    b.v.set((tx - b.p.x) / time, (ty - b.p.y + 0.5 * 9 * time * time) / time, (tz - b.p.z) / time);
    b.live = true;
  }
  const say = (text: string, seconds = 2.4) => { rally.message = text; rally.until = clock + seconds; };

  // ───── Sandcastle you build in stages ─────
  const castle = new Group();
  const castleSpot = { x: -95.5, z: 85.6 };
  castle.position.set(castleSpot.x, beachHeight(castleSpot.z), castleSpot.z);
  group.add(castle);
  const castleSand = new MeshStandardMaterial({ color: "#d9bf8a", roughness: 1 });
  const at = (mesh: Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    return mesh;
  };
  const stages: (() => Object3D[])[] = [
    () => [at(new Mesh(new CylinderGeometry(1.1, 1.3, 0.35, 20), castleSand), 0, 0.17, 0)],
    () => [-0.7, 0.7].flatMap((sx) => [-0.7, 0.7].map((sz) => at(new Mesh(new CylinderGeometry(0.2, 0.24, 0.6, 12), castleSand), sx, 0.62, sz))),
    () => [at(new Mesh(new BoxGeometry(1.1, 0.45, 1.1), castleSand), 0, 0.57, 0)],
    () => [at(new Mesh(new ConeGeometry(0.35, 0.7, 14), castleSand), 0, 1.15, 0), at(new Mesh(new PlaneGeometry(0.3, 0.2), stripeA[0]), 0.15, 1.75, 0), at(new Mesh(new CylinderGeometry(0.012, 0.012, 0.5, 4), poleMat), 0, 1.6, 0)],
  ];
  let castleStage = 0;
  const bucket = new Mesh(new CylinderGeometry(0.16, 0.12, 0.26, 14, 1, true), stripeA[1]);
  bucket.position.set(castleSpot.x + 1.6, beachHeight(castleSpot.z) + 0.13, castleSpot.z + 0.4);
  group.add(shadowed(bucket));
  const spots: BeachSpot[] = [{ id: "castle", kind: "castle", ...castleSpot, radius: 2.4, label: "Build the sandcastle", sub: "Beach activity · stage 0/4" }];

  // ───── Seashells to collect ─────
  const shellMaterial = new MeshStandardMaterial({ color: "#ffe9e0", roughness: 0.4, emissive: new Color("#ffb7a0"), emissiveIntensity: 0.25 });
  const shells = Array.from({ length: 8 }, (_, i) => {
    const x = beach.minX + 6 + ((i * 9.1 + random() * 5) % (width - 12));
    const z = shoreZ + 2.5 + random() * (waterlineZ - shoreZ - 3);
    const shell = new Mesh(new SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), shellMaterial);
    shell.scale.set(1, 0.55, 1.3);
    shell.position.set(x, beachHeight(z) + 0.01, z);
    shell.rotation.y = random() * 6;
    group.add(shell);
    return { mesh: shell, x, z, found: false };
  });

  // ───── Crabs scuttling sideways near the water ─────
  const crabMaterial = new MeshStandardMaterial({ color: "#d4472e", roughness: 0.6 });
  const crabs = Array.from({ length: 4 }, (_, i) => {
    const g = new Group();
    const body = new Mesh(new SphereGeometry(0.13, 12, 8), crabMaterial);
    body.scale.set(1.3, 0.55, 1);
    g.add(body);
    for (const side of [-1, 1]) {
      const claw = new Mesh(new SphereGeometry(0.05, 8, 6), crabMaterial);
      claw.position.set(side * 0.12, 0.02, 0.14);
      g.add(claw);
      for (let k = 0; k < 3; k++) {
        const leg = new Mesh(new BoxGeometry(0.12, 0.015, 0.015), crabMaterial);
        leg.position.set(side * 0.16, -0.02, -0.06 + k * 0.06);
        leg.rotation.z = side * 0.5;
        g.add(leg);
      }
    }
    group.add(g);
    return { g, x: -112 + i * 18 + random() * 6, z: waterlineZ - 1.2 - random() * 1.5, dir: random() > 0.5 ? 1 : -1, pause: random() * 3, home: 0 };
  });
  crabs.forEach((c) => { c.home = c.x; });

  // ───── Wading: splash rings around the feet ─────
  const ringMaterial = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false });
  const rings = Array.from({ length: 6 }, () => {
    const ring = new Mesh(new RingGeometry(0.25, 0.32, 24).rotateX(-Math.PI / 2), ringMaterial.clone());
    ring.visible = false;
    group.add(ring);
    return { ring, age: 9 };
  });
  let ringTimer = 0;
  let nextRing = 0;

  // Sunbathers on some loungers.
  const sunbathers = [0, 3, 6, 9].map((index, i) => {
    const seat = seats[index];
    const avatar = createAvatar({ jacket: ["#f2f2f2", "#ff5f8a", "#3fd0ee", "#ffcf7a"][i], jacketLight: "#ffffff", seams: "#333", backpack: false, seed: 9 + i });
    avatar.group.position.set(seat.x, seat.y - 0.08, seat.z);
    avatar.group.rotation.y = -seat.heading;
    group.add(shadowed(avatar.group));
    return avatar;
  });
  const freeSeats = seats.filter((_, i) => ![0, 3, 6, 9].includes(i));

  const volleyZone = { minX: court.minX - 3, maxX: court.maxX + 3, minZ: court.minZ - 2, maxZ: court.maxZ + 3 };

  return {
    group,
    colliders,
    seats: freeSeats,
    spots,
    floor: beachFloor,
    /** Advance the castle; returns its new stage (0–4). */
    buildCastle() {
      if (castleStage >= stages.length) {
        castle.clear();
        castleStage = 0;
        spots[0].label = "Build the sandcastle";
        spots[0].sub = "Beach activity · stage 0/4";
        return 0;
      }
      for (const part of stages[castleStage]()) {
        part.castShadow = part.receiveShadow = true;
        castle.add(part);
      }
      castleStage++;
      spots[0].label = castleStage >= stages.length ? "Knock it down and start again" : "Keep building";
      spots[0].sub = `Beach activity · stage ${castleStage}/${stages.length}`;
      return castleStage;
    },
    debug: () => ({ ball: b.p.toArray(), live: b.live, rally: rally.count, mate: { ...mate } }),
    /**
     * Runs the beach and the volleyball rally. Returns the HUD while you are on the court,
     * and the index of a shell found this frame.
     */
    update(dt: number, player: Point & { y: number }, action: boolean, moving: boolean, time: number, frozen: boolean): { hud: GameHud | null; shell: number | null; shellsFound: number } {
      const step = frozen ? 0 : Math.min(dt, 0.05);
      clock += step;
      // Surf.
      foams.forEach((foam, i) => {
        const wash = Math.sin(time * 0.55 + i * 2.1);
        foam.position.z = waterlineZ - 0.4 + wash * 0.9 - i * 0.8;
        (foam.material as MeshBasicMaterial).opacity = 0.35 + (wash * 0.5 + 0.5) * 0.45;
        (foam.material as MeshBasicMaterial).map!.offset.x = time * 0.01 * (i ? -1 : 1);
      });

      // Crabs.
      for (const crab of crabs) {
        crab.pause -= step;
        if (crab.pause < 0) {
          crab.x += crab.dir * step * 0.9;
          if (Math.abs(crab.x - crab.home) > 4) { crab.dir *= -1; crab.pause = 1 + Math.random() * 2; }
          if (Math.hypot(player.x - crab.x, player.z - crab.z) < 2) { crab.dir = player.x < crab.x ? 1 : -1; crab.x += crab.dir * step * 2.5; }
        }
        crab.g.position.set(crab.x, beachHeight(crab.z) + 0.07 + Math.abs(Math.sin(time * 14)) * 0.01 * (crab.pause < 0 ? 1 : 0), crab.z);
      }

      // Wading rings.
      const inWater = inside(beach, player.x, player.z) && player.z > waterlineZ - 0.3 && player.y < waterLevel + 0.05;
      ringTimer += step;
      if (inWater && moving && ringTimer > 0.35) {
        ringTimer = 0;
        const r = rings[nextRing++ % rings.length];
        r.age = 0;
        r.ring.position.set(player.x, waterLevel + 0.03, player.z);
        r.ring.visible = true;
      }
      for (const r of rings) {
        if (r.age > 1.4) { r.ring.visible = false; continue; }
        r.age += step;
        r.ring.scale.setScalar(1 + r.age * 2.2);
        (r.ring.material as MeshBasicMaterial).opacity = 0.55 * (1 - r.age / 1.4);
      }

      // Shells.
      let shell: number | null = null;
      shells.forEach((s, i) => {
        s.mesh.rotation.y += step * 0.6;
        if (!s.found && Math.hypot(player.x - s.x, player.z - s.z) < 0.9) {
          s.found = true;
          s.mesh.visible = false;
          shell = i;
        }
      });
      const shellsFound = shells.filter((s) => s.found).length;

      // Sunbathers breathe.
      for (const avatar of sunbathers) avatar.animate(dt, 0, false, false, "seated");

      // ───── Volleyball ─────
      const onCourt = inside(volleyZone, player.x, player.z);
      const pressed = action && !wasAction;
      wasAction = action;
      const playerSide = player.x < netX ? -1 : 1;
      const ground = beachHeight(b.p.z) + 0.21;
      if (b.live) {
        b.v.y -= 9 * step;
        b.p.addScaledVector(b.v, step);
        // The net: a ball crossing it below the tape drops.
        if (Math.abs(b.p.x - netX) < 0.15 && b.p.y < beachHeight(volley.z) + 2.43 && b.p.y > beachHeight(volley.z) + 1.5 && Math.abs(b.p.z - volley.z) < 5) {
          b.v.x *= -0.25;
          b.v.z *= 0.5;
        }
        if (b.p.y <= ground) {
          b.p.y = ground;
          b.live = false;
          const side = b.p.x < netX ? -1 : 1;
          const inBounds = inside(court, b.p.x, b.p.z);
          if (rally.count > 0) {
            const mateSide = -playerSide as -1 | 1;
            const playerWon = (side === mateSide && inBounds) || (side === playerSide && !inBounds && b.owner === mateSide);
            say(playerWon ? `Point! Rally of ${rally.count}.` : rally.count > 1 ? `Rally over at ${rally.count}. Serve again.` : "The ball dropped. Serve again.");
          }
          rally.best = Math.max(rally.best, rally.count);
          rally.count = 0;
          b.v.set(0, 0, 0);
        }
      } else if (b.v.lengthSq() === 0) {
        b.p.y = ground;
      }
      // Player bump: auto-aimed into the far court.
      if (pressed && onCourt) {
        const dx = b.p.x - player.x, dz = b.p.z - player.z;
        const reach = Math.hypot(dx, dz);
        if (reach < 2.1 && b.p.y < player.y + 3) {
          const side = playerSide;
          const tx = netX - side * (2.5 + Math.random() * 4), tz = volley.z + (Math.random() - 0.5) * 6;
          if (!b.live) b.p.y = Math.max(b.p.y, player.y + 1);
          launch(tx, tz, beachHeight(tz) + 1.3, 1.55);
          b.owner = side as -1 | 1;
          rally.count++;
          mate.tx = tx;
          mate.tz = tz;
          if (rally.count === 1) say("Nice serve!", 1.2);
        } else if (reach < 4) {
          say("Get closer to the ball.", 1.2);
        }
      }
      // Partner: runs to the landing spot on the other side and bumps it back to you.
      const mateSide = -playerSide;
      if (!onCourt) { mate.tx = netX + mateSide * 4; mate.tz = volley.z; }
      else if (!b.live || b.owner === mateSide) { mate.tx = netX + mateSide * 4.5; mate.tz = volley.z; }
      mate.hitCooldown -= step;
      const mx = mate.tx - mate.x, mz = mate.tz - mate.z;
      const md = Math.hypot(mx, mz);
      const pace = md > 0.15 ? Math.min(5.2, md * 3) : 0;
      if (md > 0.01) {
        mate.x += (mx / md) * Math.min(md, pace * step);
        mate.z += (mz / md) * Math.min(md, pace * step);
      }
      mate.speed = pace;
      const faceBall = Math.atan2(b.p.x - mate.x, -(b.p.z - mate.z));
      mate.heading = md > 0.4 ? Math.atan2(mx, -mz) : faceBall;
      if (b.live && b.owner !== mateSide && mate.hitCooldown <= 0 && Math.sign(b.p.x - netX) === mateSide) {
        const reach = Math.hypot(b.p.x - mate.x, b.p.z - mate.z);
        if (reach < 1.4 && b.p.y < beachHeight(b.p.z) + 2.4 && b.v.y < 0) {
          // Return to where the player stands, staying inside your half.
          const tx = Math.min(court.maxX - 1, Math.max(court.minX + 1, player.x));
          const tz = Math.min(court.maxZ - 1, Math.max(court.minZ + 1, player.z));
          const harder = Math.min(0.5, rally.count * 0.03);
          launch(Math.sign(tx - netX) === playerSide ? tx : netX + playerSide * 4, tz, beachHeight(tz) + 1.4, 1.75 - harder);
          b.owner = mateSide as -1 | 1;
          rally.count++;
          mate.hitCooldown = 0.5;
        }
      }
      partner.group.position.set(mate.x, beachHeight(mate.z), mate.z);
      partner.group.rotation.y = -mate.heading;
      partner.animate(dt, mate.speed, mate.hitCooldown > 0.2, false);
      ball.position.copy(b.p);
      if (b.live) { ball.rotation.x += step * 6; ball.rotation.z += step * 4; }

      let hud: GameHud | null = null;
      if (onCourt) {
        hud = {
          id: "volley",
          name: "Beach Volleyball",
          how: "Stand near the ball and press F to bump it over the net. Your partner sends it back: keep the rally alive!",
          stats: [{ label: "Rally", value: String(rally.count) }, { label: "Best", value: String(rally.best) }],
          charge: null,
          sweet: null,
          message: clock < rally.until ? rally.message : null,
        };
      }
      return { hud, shell, shellsFound };
    },
    shellCount: shells.length,
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          const list = (Array.isArray(object.material) ? object.material : [object.material]) as Material[];
          list.forEach((m) => {
            (m as MeshStandardMaterial).map?.dispose();
            m.dispose();
          });
        }
      });
      sandMap.dispose();
      foamMap.dispose();
    },
  };
}
