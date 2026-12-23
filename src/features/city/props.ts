import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Collider } from "@/features/world/exploration-motion";
import {
  crossings,
  games,
  inside,
  landmarks,
  park,
  pier,
  plazas,
  pond,
  pool,
  rect,
  ROAD,
  roads,
  shoreZ,
  sidewalks,
  SIDEWALK,
  sportsPark,
  towers,
  type Rect,
} from "./layout";
import { seeded } from "./textures";

type Placement = { x: number; z: number; scale: number; rotation: number; tint?: number };

const random = seeded(2024);
const blockers: Rect[] = [
  ...landmarks.map((l) => rect(l.x, l.z, l.width + 6, l.depth + 6)),
  ...towers.map((t) => ({ minX: t.minX - 3, maxX: t.maxX + 3, minZ: t.minZ - 3, maxZ: t.maxZ + 3 })),
  rect(pool.minX / 2 + pool.maxX / 2, (pool.minZ + pool.maxZ) / 2, 22, 18),
  rect(pond.x, pond.z, pond.rx * 2 + 5, pond.rz * 2 + 5),
  ...games.map((g) => g.zone),
  ...crossings.map((c) => ({ minX: c.minX - 2, maxX: c.maxX + 2, minZ: c.minZ - 2, maxZ: c.maxZ + 2 })),
];
const onRoad = (x: number, z: number, pad = 0) => roads.some((r) => inside(r, x, z, pad));
const blocked = (x: number, z: number) => blockers.some((r) => inside(r, x, z));
const paved = (x: number, z: number) => plazas.some((r) => inside(r, x, z)) || sidewalks.some((r) => inside(r, x, z));

/** Crown made of overlapping, softly lumpy blobs with smooth, sphere-like normals. */
function crownGeometry(seed: number) {
  const rand = seeded(seed);
  const blobs: BufferGeometry[] = [];
  const shape: [number, number, number, number][] = [[0, 0, 0, 1.25], [0.75, -0.2, 0.3, 0.9], [-0.7, -0.1, -0.35, 0.95], [0.1, 0.55, -0.5, 0.85], [-0.2, 0.35, 0.65, 0.8]];
  for (const [x, y, z, r] of shape) {
    const blob = new IcosahedronGeometry(1, 3);
    const p = blob.attributes.position;
    const n = blob.attributes.normal;
    const phase = rand() * 10;
    for (let i = 0; i < p.count; i++) {
      const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i);
      // Lumps depend only on direction, so shared vertices stay welded.
      const k = r * (1 + 0.08 * Math.sin(dx * 5 + phase) * Math.sin(dy * 4 + phase) + 0.05 * Math.sin(dz * 6 - phase));
      p.setXYZ(i, dx * k + x, dy * k * 0.92 + y, dz * k + z);
      n.setXYZ(i, dx, dy, dz);
    }
    blobs.push(blob);
  }
  const merged = mergeGeometries(blobs, false);
  blobs.forEach((b) => b.dispose());
  return merged;
}

function coniferGeometry() {
  const parts = [new ConeGeometry(1.3, 2.4, 9), new ConeGeometry(1.0, 2.0, 9), new ConeGeometry(0.65, 1.6, 9)];
  parts[0].translate(0, 0, 0);
  parts[1].translate(0, 1.2, 0);
  parts[2].translate(0, 2.25, 0);
  const merged = mergeGeometries(parts.map((p) => p.toNonIndexed()), false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function palmLeaves() {
  const leaves: BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const leaf = new BoxGeometry(0.42, 0.04, 2.6, 1, 1, 6);
    const p = leaf.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const z = p.getZ(v) + 1.3; // 0..2.6 from the trunk outwards
      p.setY(v, p.getY(v) - z * z * 0.12);
      p.setX(v, p.getX(v) * (1 - z / 3.2));
    }
    leaf.translate(0, 0, 1.3);
    leaf.rotateY((i / 8) * Math.PI * 2);
    leaves.push(leaf.toNonIndexed());
    leaf.dispose();
  }
  const merged = mergeGeometries(leaves, false);
  merged.computeVertexNormals();
  leaves.forEach((l) => l.dispose());
  return merged;
}

function benchGeometry() {
  const parts = [
    new BoxGeometry(1.9, 0.07, 0.5).translate(0, 0.45, 0),
    new BoxGeometry(1.9, 0.42, 0.06).translate(0, 0.72, -0.23),
    new BoxGeometry(0.07, 0.45, 0.45).translate(-0.85, 0.22, 0),
    new BoxGeometry(0.07, 0.45, 0.45).translate(0.85, 0.22, 0),
  ];
  const merged = mergeGeometries(parts.map((p) => p.toNonIndexed()), false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,214,150,0.9)");
  gradient.addColorStop(0.4, "rgba(255,190,120,0.35)");
  gradient.addColorStop(1, "rgba(255,170,100,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function instanced(geometry: BufferGeometry, material: Material, items: Placement[], y: (p: Placement) => number, shadow = true, colors?: Color[]) {
  const mesh = new InstancedMesh(geometry, material, Math.max(1, items.length));
  mesh.count = items.length;
  const dummy = new Object3D();
  items.forEach((item, index) => {
    dummy.position.set(item.x, y(item), item.z);
    dummy.rotation.set(0, item.rotation, 0);
    dummy.scale.setScalar(item.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (colors) mesh.setColorAt(index, colors[index % colors.length]);
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

export function createProps() {
  const group = new Group();
  group.name = "Street furniture and nature";
  const colliders: Collider[] = [];
  const deciduous: Placement[] = [];
  const conifers: Placement[] = [];
  const palms: Placement[] = [];
  const lamps: Placement[] = [];
  const benches: Placement[] = [];

  const tree = (x: number, z: number, kind: "d" | "c" = "d", scale = 0.85 + random() * 0.45) => {
    (kind === "d" ? deciduous : conifers).push({ x, z, scale, rotation: random() * Math.PI * 2, tint: random() });
    colliders.push({ ...rect(x, z, 0.6, 0.6), height: 3 });
  };

  // Boulevard avenue of trees, lamps and benches.
  for (let z = -108; z <= 50; z += 11) {
    if ([45, 0, -45].some((c) => Math.abs(z - c) < 9)) continue;
    if (z > 4 && z < 40) continue; // Nexus Square stays open
    if (z > -102 && z < -54) continue; // tower plaza
    tree(-6.3, z);
    tree(6.3, z);
    if ((z + 108) % 22 === 0) {
      benches.push({ x: -5.1, z: z + 5.5, scale: 1, rotation: Math.PI / 2 }, { x: 5.1, z: z + 5.5, scale: 1, rotation: -Math.PI / 2 });
      colliders.push({ ...rect(-5.1, z + 5.5, 0.6, 2), height: 0.5 }, { ...rect(5.1, z + 5.5, 0.6, 2), height: 0.5 });
    }
  }
  for (let z = -112; z <= 50; z += 16) {
    if ([45, 0, -45].some((c) => Math.abs(z - c) < 8)) continue;
    lamps.push({ x: -7.4, z, scale: 1, rotation: Math.PI / 2 }, { x: 7.4, z, scale: 1, rotation: -Math.PI / 2 });
  }

  // Street trees and lamps on the outer edge of every sidewalk.
  for (const road of roads) {
    const along = road.axis === "x";
    const from = (along ? road.minX : road.minZ) + 6;
    const to = (along ? road.maxX : road.maxZ) - 6;
    const mid = along ? (road.minZ + road.maxZ) / 2 : (road.minX + road.maxX) / 2;
    for (const side of [-1, 1]) {
      const offset = side * (ROAD / 2 + SIDEWALK - 0.9);
      for (let t = from; t <= to; t += 15) {
        const x = along ? t : mid + offset;
        const z = along ? mid + offset : t;
        if (onRoad(x, z, 1) || blocked(x, z)) continue;
        if (Math.abs(x) < 9) continue; // boulevard has its own planting
        tree(x, z);
      }
      for (let t = from + 7; t <= to; t += 22) {
        const x = along ? t : mid + offset;
        const z = along ? mid + offset : t;
        if (onRoad(x, z, 1) || blocked(x, z) || Math.abs(x) < 9) continue;
        lamps.push({ x, z, scale: 1, rotation: along ? (side > 0 ? Math.PI : 0) : side > 0 ? -Math.PI / 2 : Math.PI / 2 });
      }
    }
  }

  // Waterfront: palms, benches facing the bay and lamps along the railing.
  for (let x = -120; x <= 120; x += 12) {
    if ((x > pier.minX - 4 && x < pier.maxX + 4) || Math.abs(x) < 7) continue;
    const z = 74;
    if (!blocked(x, z)) {
      palms.push({ x, z: z + 1.5, scale: 0.9 + random() * 0.35, rotation: random() * 6.28 });
      colliders.push({ ...rect(x, z + 1.5, 0.6, 0.6), height: 3 });
    }
    if (!blocked(x + 6, 76) && Math.abs(x + 6) > 3) {
      benches.push({ x: x + 6, z: 76.2, scale: 1, rotation: Math.PI });
      colliders.push({ ...rect(x + 6, 76.2, 2, 0.6), height: 0.5 });
    }
    if (!blocked(x + 3, 77.6)) lamps.push({ x: x + 3, z: 77.6, scale: 1, rotation: Math.PI });
  }

  // Nexus Square: corner trees and benches around the pool.
  for (const [x, z] of [[-13, 11], [13, 11], [-13, 34], [13, 34]]) tree(x, z, "d", 1.2);
  for (const [x, z, r] of [[-10, 22, Math.PI / 2], [10, 22, -Math.PI / 2], [0, 31, Math.PI]] as const) {
    benches.push({ x, z, scale: 1, rotation: r });
    colliders.push({ ...rect(x, z, Math.abs(r) === Math.PI ? 2 : 0.6, Math.abs(r) === Math.PI ? 0.6 : 2), height: 0.5 });
  }

  // Park: a mixed woodland around the pond and path ring.
  const cx = (park.minX + park.maxX) / 2, cz = (park.minZ + park.maxZ) / 2;
  for (let i = 0; i < 70; i++) {
    const x = park.minX + 2 + random() * (park.maxX - park.minX - 4);
    const z = park.minZ + 2 + random() * (park.maxZ - park.minZ - 4);
    const ring = Math.hypot((x - cx) / ((park.maxX - park.minX) / 2 - 4), (z - cz) / ((park.maxZ - park.minZ) / 2 - 3));
    if (Math.abs(ring - 1) < 0.12 || blocked(x, z)) continue;
    tree(x, z, random() < 0.3 ? "c" : "d", 0.9 + random() * 0.6);
  }
  for (let a = 0; a < 6; a++) {
    const angle = (a / 6) * Math.PI * 2;
    lamps.push({ x: cx + Math.cos(angle) * ((park.maxX - park.minX) / 2 - 6), z: cz + Math.sin(angle) * ((park.maxZ - park.minZ) / 2 - 5), scale: 0.85, rotation: angle });
  }

  // Remaining lawns: scattered trees, denser towards the edges of the world.
  for (let x = -122; x <= 122; x += 9) {
    for (let z = -112; z <= 50; z += 9) {
      const jx = x + (random() - 0.5) * 6, jz = z + (random() - 0.5) * 6;
      if (random() > 0.32) continue;
      if (onRoad(jx, jz, 4) || paved(jx, jz) || blocked(jx, jz) || inside(park, jx, jz, 2)) continue;
      if (inside(sportsPark, jx, jz) && !(jx > 116 || jz < -108)) continue;
      tree(jx, jz, random() < 0.35 ? "c" : "d");
    }
  }
  // Sports park perimeter.
  for (let z = -108; z <= 46; z += 10) {
    if (!blocked(121, z)) tree(121, z, "c", 1.1);
  }

  // Materials and meshes.
  const bark = new MeshStandardMaterial({ color: "#5b4636", roughness: 0.95 });
  const leaf = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 });
  const needle = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, flatShading: true });
  const frond = new MeshStandardMaterial({ color: "#5c8d3c", roughness: 0.8, side: 2 });
  const leafColors = ["#4d7d36", "#5a8c3c", "#3f6f31", "#6c9644", "#47783a"].map((c) => new Color(c));
  const needleColors = ["#2f5a3a", "#355f3c", "#284f33"].map((c) => new Color(c));

  const all = [...deciduous, ...conifers];
  const trunk = new CylinderGeometry(0.16, 0.26, 1, 7);
  trunk.translate(0, 0.5, 0);
  const trunks = new InstancedMesh(trunk, bark, all.length + palms.length);
  const dummy = new Object3D();
  all.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(0, t.rotation, 0);
    dummy.scale.set(t.scale, t.scale * (deciduous.includes(t) ? 3.1 : 1.6), t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
  });
  palms.forEach((p, i) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0.06, p.rotation, 0.05);
    dummy.scale.set(p.scale * 0.85, p.scale * 6.2, p.scale * 0.85);
    dummy.updateMatrix();
    trunks.setMatrixAt(all.length + i, dummy.matrix);
  });
  trunks.castShadow = trunks.receiveShadow = true;
  group.add(trunks);

  const crowns = instanced(crownGeometry(9), leaf, deciduous, (t) => t.scale * 3.1 + t.scale * 1.05, true,
    deciduous.map((t) => leafColors[Math.floor((t.tint ?? 0) * leafColors.length)]));
  // Crowns are a little larger than their trunk scale.
  for (let i = 0; i < deciduous.length; i++) {
    const m = new Matrix4();
    crowns.getMatrixAt(i, m);
    m.scale(dummy.scale.set(1.35, 1.25, 1.35));
    crowns.setMatrixAt(i, m);
  }
  group.add(crowns);
  group.add(instanced(coniferGeometry(), needle, conifers, (t) => t.scale * 1.4 + 1.1, true,
    conifers.map((t) => needleColors[Math.floor((t.tint ?? 0) * needleColors.length)])));
  group.add(instanced(palmLeaves(), frond, palms, (p) => p.scale * 6.15, true));

  // Lamps: pole, arm, glowing head and a light pool on the ground.
  const pole = new CylinderGeometry(0.06, 0.09, 5.2, 8).translate(0, 2.6, 0);
  const arm = new BoxGeometry(0.08, 0.08, 1.3).translate(0, 5.15, 0.6);
  const head = new BoxGeometry(0.34, 0.12, 0.7).translate(0, 5.08, 1.15);
  const metal = new MeshStandardMaterial({ color: "#272d33", roughness: 0.45, metalness: 0.6 });
  const bulb = new MeshStandardMaterial({ color: "#fff3dc", emissive: new Color("#ffcf8a"), emissiveIntensity: 0.1 });
  // Real light from the lamps nearest the viewer; the rest glow and paint a pool on the ground.
  const heads = lamps.map((l) => ({ x: l.x + Math.sin(l.rotation) * 1.15, z: l.z + Math.cos(l.rotation) * 1.15 }));
  const lampLights = Array.from({ length: 12 }, () => {
    const light = new PointLight("#ffc98a", 0, 20, 1.5);
    light.position.set(0, -100, 0);
    group.add(light);
    return light;
  });
  let assignAt = { x: Infinity, z: Infinity };
  group.add(instanced(pole, metal, lamps, () => 0));
  group.add(instanced(arm, metal, lamps, () => 0, false));
  group.add(instanced(head, bulb, lamps, () => 0, false));
  const poolMaterial = new MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  const glow = new PlaneGeometry(7, 7).rotateX(-Math.PI / 2);
  const pools = instanced(glow, poolMaterial, lamps.map((l) => ({ ...l, x: l.x + Math.sin(l.rotation) * 1.15, z: l.z + Math.cos(l.rotation) * 1.15 })), () => 0.09, false);
  pools.renderOrder = 2;
  group.add(pools);
  for (const l of lamps) colliders.push({ ...rect(l.x, l.z, 0.35, 0.35), height: 5 });

  const wood = new MeshStandardMaterial({ color: "#8a6446", roughness: 0.7 });
  group.add(instanced(benchGeometry(), wood, benches, () => 0.04));

  // Bins beside some benches.
  const binSpots = benches.filter((_, i) => i % 3 === 0).map((b) => ({ ...b, x: b.x + Math.cos(b.rotation) * 1.4, z: b.z - Math.sin(b.rotation) * 1.4 }));
  const bin = new CylinderGeometry(0.28, 0.25, 0.9, 12).translate(0, 0.45, 0);
  group.add(instanced(bin, metal, binSpots, () => 0.04));
  for (const b of binSpots) colliders.push({ ...rect(b.x, b.z, 0.55, 0.55), height: 0.9 });

  // Seats: you sit facing away from the backrest.
  const seats = benches.map((b) => {
    const heading = Math.PI - b.rotation;
    return { x: b.x + Math.sin(heading) * 0.08, z: b.z - Math.cos(heading) * 0.08, y: 0.49, heading };
  });

  // Promenade near the shore stays clear of colliders that block the railing view.
  const shoreSafe = colliders.filter((c) => c.minZ < shoreZ);

  return {
    group,
    colliders: shoreSafe,
    seats,
    update(darkness: number, x = 0, z = 0) {
      bulb.emissiveIntensity = 0.05 + darkness * 6;
      poolMaterial.opacity = darkness * 0.8;
      if (Math.hypot(x - assignAt.x, z - assignAt.z) > 4) {
        assignAt = { x, z };
        const nearest = heads
          .map((h) => ({ h, d: (h.x - x) ** 2 + (h.z - z) ** 2 }))
          .sort((a, b) => a.d - b.d)
          .slice(0, lampLights.length);
        lampLights.forEach((light, i) => {
          const h = nearest[i]?.h;
          if (h) light.position.set(h.x, 4.85, h.z);
        });
      }
      const intensity = darkness > 0.08 ? darkness * 34 : 0;
      for (const light of lampLights) light.intensity = intensity;
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh || object instanceof InstancedMesh) {
          object.geometry.dispose();
          const m = object.material as Material;
          (m as MeshBasicMaterial).map?.dispose();
          m.dispose();
        }
      });
    },
  };
}
