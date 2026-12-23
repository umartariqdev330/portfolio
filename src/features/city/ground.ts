import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  SphereGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  crossings,
  inside,
  park,
  pier,
  beach,
  plazas,
  pond,
  pool,
  ROAD,
  roads,
  shoreZ,
  sidewalks,
  world,
  type Rect,
} from "./layout";
import { makeAsphalt, makeConcrete, makeGrass, makePaving, makeWaterNormals, makeWood } from "./textures";

/** Surface heights, layered so coplanar surfaces never fight. The player walks at FLOOR. */
export const FLOOR = 0.06;
const Y = { grass: 0, sidewalk: 0.03, plaza: 0.045, road: 0.06, paint: 0.072 };

/** A horizontal rectangle with UVs in world metres divided by `tile`. */
function slab(r: Rect, y: number, tile: number) {
  const width = r.maxX - r.minX;
  const depth = r.maxZ - r.minZ;
  const geometry = new PlaneGeometry(width, depth);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate((r.minX + r.maxX) / 2, y, (r.minZ + r.maxZ) / 2);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / tile, -position.getZ(i) / tile);
  return geometry;
}

function box(x: number, y: number, z: number, w: number, h: number, d: number) {
  const geometry = new BoxGeometry(w, h, d);
  geometry.translate(x, y, z);
  return geometry;
}

function merged(parts: BufferGeometry[], material: Material, receive = true, cast = false) {
  const mesh = new Mesh(mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)), false), material);
  mesh.receiveShadow = receive;
  mesh.castShadow = cast;
  parts.forEach((part) => part.dispose());
  return mesh;
}

/** Splits [from, to] around the spans other roads occupy, so paint stops at junctions. */
function openSpans(from: number, to: number, blocked: [number, number][]) {
  const spans: [number, number][] = [];
  let start = from;
  for (const [a, b] of blocked.sort((p, q) => p[0] - q[0])) {
    if (b <= start || a >= to) continue;
    if (a > start) spans.push([start, a]);
    start = Math.max(start, b);
  }
  if (start < to) spans.push([start, to]);
  return spans;
}

export function createGround() {
  const group = new Group();
  group.name = "Ground";
  const grassMap = makeGrass();
  const grass = new MeshStandardMaterial({ map: grassMap, roughness: 0.95, color: "#ffffff" });
  const paving = new MeshStandardMaterial({ map: makePaving(), roughness: 0.82, color: "#c4c0b8" });
  const concrete = new MeshStandardMaterial({ map: makeConcrete(), roughness: 0.88, color: "#b9b7b2" });
  const asphalt = new MeshStandardMaterial({ map: makeAsphalt(), roughness: 0.9 });
  const paint = new MeshStandardMaterial({ color: "#f1f1ec", roughness: 0.7 });
  const yellow = new MeshStandardMaterial({ color: "#e8c547", roughness: 0.7 });
  const stone = new MeshStandardMaterial({ color: "#9d9a93", roughness: 0.85, map: makeConcrete() });
  const steel = new MeshStandardMaterial({ color: "#2e353b", roughness: 0.35, metalness: 0.75 });
  const wood = new MeshStandardMaterial({ map: makeWood(), roughness: 0.7 });

  // Land runs to the horizon on three sides; the bay opens south of the seawall.
  const land = slab({ minX: -900, maxX: 900, minZ: -900, maxZ: shoreZ }, Y.grass, 7);
  group.add(merged([land], grass));

  group.add(merged(plazas.map((r) => slab(r, Y.plaza, 4)), paving));
  group.add(merged(sidewalks.map((r) => slab(r, Y.sidewalk, 3)), concrete));
  group.add(merged(roads.map((r) => slab(r, Y.road, 9)), asphalt));

  // Road markings: dashed centre lines and solid edge lines that stop at junctions.
  const white: BufferGeometry[] = [];
  const centre: BufferGeometry[] = [];
  for (const road of roads) {
    const along = road.axis === "x";
    const from = along ? road.minX : road.minZ;
    const to = along ? road.maxX : road.maxZ;
    const mid = along ? (road.minZ + road.maxZ) / 2 : (road.minX + road.maxX) / 2;
    const blocked = roads
      .filter((other) => other !== road && other.axis !== road.axis)
      .map((other) => (along ? [other.minX, other.maxX] : [other.minZ, other.maxZ]) as [number, number])
      .concat(crossings.filter((c) => (along ? inside(road, (c.minX + c.maxX) / 2, mid) : inside(road, mid, (c.minZ + c.maxZ) / 2)))
        .map((c) => (along ? [c.minX - 0.5, c.maxX + 0.5] : [c.minZ - 0.5, c.maxZ + 0.5]) as [number, number]));
    for (const [a, b] of openSpans(from, to, blocked)) {
      for (const offset of [-(ROAD / 2 - 0.35), ROAD / 2 - 0.35]) {
        const length = b - a;
        const c = (a + b) / 2;
        white.push(along ? box(c, Y.paint, mid + offset, length, 0.01, 0.14) : box(mid + offset, Y.paint, c, 0.14, 0.01, length));
      }
      for (let t = a + 1; t + 3 <= b - 1; t += 6) {
        centre.push(along ? box(t + 1.5, Y.paint, mid, 3, 0.01, 0.16) : box(mid, Y.paint, t + 1.5, 0.16, 0.01, 3));
      }
    }
  }
  for (const c of crossings) {
    const acrossZ = c.maxZ - c.minZ > c.maxX - c.minX; // pedestrians walk along z
    if (acrossZ) {
      for (let z = c.minZ + 0.6; z < c.maxZ - 0.4; z += 1.1) white.push(box((c.minX + c.maxX) / 2, Y.paint + 0.002, z, c.maxX - c.minX - 1, 0.01, 0.55));
    } else {
      for (let x = c.minX + 0.6; x < c.maxX - 0.4; x += 1.1) white.push(box(x, Y.paint + 0.002, (c.minZ + c.maxZ) / 2, 0.55, 0.01, c.maxZ - c.minZ - 1));
    }
  }
  group.add(merged(white, paint));
  group.add(merged(centre, yellow));

  // Distant hills ring the city; fog turns them into soft silhouettes.
  const hills: BufferGeometry[] = [];
  const hillRandom = (n: number) => (Math.sin(n * 127.1) * 43758.5453) % 1;
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    if (Math.sin(angle) > 0.45) continue; // keep the view out over the bay open
    const radius = 760 + Math.abs(hillRandom(i)) * 160;
    const hill = new SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    hill.scale(170 + Math.abs(hillRandom(i + 9)) * 140, 45 + Math.abs(hillRandom(i + 3)) * 75, 150 + Math.abs(hillRandom(i + 5)) * 110);
    hill.translate(Math.cos(angle) * radius, -4, Math.sin(angle) * radius);
    hills.push(hill.toNonIndexed());
    hill.dispose();
  }
  group.add(merged(hills, new MeshStandardMaterial({ color: "#56704f", roughness: 1 }), false, false));

  // Seawall, railing and pier.
  const wall: BufferGeometry[] = [box(0, -0.9, shoreZ + 0.5, 1800, 1.9, 1)];
  const rails: BufferGeometry[] = [];
  for (let x = world.minX; x <= world.maxX; x += 2.5) {
    if (x > pier.minX - 0.5 && x < pier.maxX + 0.5) continue;
    if (x > beach.minX + 0.5 && x < beach.maxX - 0.5) continue; // open to the beach
    rails.push(box(x, 0.55, shoreZ - 0.2, 0.07, 1.05, 0.07));
  }
  for (const [a, b] of [[world.minX, beach.minX], [beach.maxX, pier.minX], [pier.maxX, world.maxX]]) {
    rails.push(box((a + b) / 2, 1.08, shoreZ - 0.2, b - a, 0.06, 0.09));
    rails.push(box((a + b) / 2, 0.6, shoreZ - 0.2, b - a, 0.04, 0.04));
  }
  group.add(merged(wall, stone, true, false));
  const deck = slab({ minX: pier.minX, maxX: pier.maxX, minZ: shoreZ, maxZ: pier.maxZ }, 0.05, 3);
  const pierDeck = merged([deck], wood);
  group.add(pierDeck);
  for (let z = shoreZ + 2; z < pier.maxZ; z += 4) {
    rails.push(box(pier.minX + 0.1, 0.55, z, 0.07, 1.05, 0.07), box(pier.maxX - 0.1, 0.55, z, 0.07, 1.05, 0.07));
  }
  rails.push(box(pier.minX + 0.1, 1.08, (shoreZ + pier.maxZ) / 2, 0.08, 0.06, pier.maxZ - shoreZ));
  rails.push(box(pier.maxX - 0.1, 1.08, (shoreZ + pier.maxZ) / 2, 0.08, 0.06, pier.maxZ - shoreZ));
  rails.push(box((pier.minX + pier.maxX) / 2, 1.08, pier.maxZ - 0.1, pier.maxX - pier.minX, 0.06, 0.08));
  group.add(merged(rails, steel, false, true));
  const piles: BufferGeometry[] = [];
  for (let z = shoreZ + 2; z < pier.maxZ; z += 4) for (const x of [pier.minX + 0.4, pier.maxX - 0.4]) piles.push(box(x, -1.2, z, 0.45, 2.4, 0.45));
  group.add(merged(piles, wood, false, false));

  // The bay: a glossy surface lit by the sky environment, with drifting wave normals.
  const normals = makeWaterNormals();
  const bayGeometry = new PlaneGeometry(1800, 1000);
  bayGeometry.rotateX(-Math.PI / 2);
  const sea = new MeshStandardMaterial({ color: "#0c3442", roughness: 0.3, metalness: 0, normalMap: normals, envMapIntensity: 0.55 });
  sea.normalMap!.repeat.set(110, 60);
  sea.normalScale.set(0.2, 0.2);
  const seaDay = new Color("#0c3442");
  const seaNight = new Color("#04121a");
  const bay = new Mesh(bayGeometry, sea);
  bay.position.set(0, -0.35, shoreZ + 500);
  bay.receiveShadow = true;
  group.add(bay);

  // Park pond and the Nexus reflecting pool: env-mapped still water.
  const stillWater = new MeshStandardMaterial({ color: "#1f5566", roughness: 0.04, metalness: 0.35, normalMap: normals.clone() });
  stillWater.normalMap!.repeat.set(4, 4);
  const pondMesh = new Mesh(new CircleGeometry(1, 48), stillWater);
  pondMesh.rotation.x = -Math.PI / 2;
  pondMesh.scale.set(pond.rx, pond.rz, 1);
  pondMesh.position.set(pond.x, 0.02, pond.z);
  const pondEdge = new Mesh(new CircleGeometry(1, 48), stone);
  pondEdge.rotation.x = -Math.PI / 2;
  pondEdge.scale.set(pond.rx + 0.8, pond.rz + 0.8, 1);
  pondEdge.position.set(pond.x, 0.012, pond.z);
  group.add(pondEdge, pondMesh);

  const poolKerb: BufferGeometry[] = [];
  const pw = pool.maxX - pool.minX, pd = pool.maxZ - pool.minZ;
  const px = (pool.minX + pool.maxX) / 2, pz = (pool.minZ + pool.maxZ) / 2;
  poolKerb.push(box(px, 0.25, pool.minZ + 0.3, pw, 0.5, 0.6), box(px, 0.25, pool.maxZ - 0.3, pw, 0.5, 0.6));
  poolKerb.push(box(pool.minX + 0.3, 0.25, pz, 0.6, 0.5, pd - 1.2), box(pool.maxX - 0.3, 0.25, pz, 0.6, 0.5, pd - 1.2));
  group.add(merged(poolKerb, stone, true, true));
  const poolMaterial = stillWater.clone();
  poolMaterial.color.set("#16485a");
  poolMaterial.normalMap = normals.clone();
  poolMaterial.normalMap.repeat.set(0.35, 0.35);
  const poolWater = new Mesh(slab({ minX: pool.minX + 0.6, maxX: pool.maxX - 0.6, minZ: pool.minZ + 0.6, maxZ: pool.maxZ - 0.6 }, 0.36, 4), poolMaterial);
  group.add(poolWater);

  // Park footpath ring.
  const ring: BufferGeometry[] = [];
  const rx = (park.maxX - park.minX) / 2 - 4, rz = (park.maxZ - park.minZ) / 2 - 3;
  const cx = (park.minX + park.maxX) / 2, cz = (park.minZ + park.maxZ) / 2;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const g = new BoxGeometry(2.4, 0.01, 4.6);
    g.rotateY(-a);
    g.translate(cx + Math.cos(a) * rx, Y.plaza, cz + Math.sin(a) * rz);
    ring.push(g);
  }
  group.add(merged(ring, paving));

  return {
    group,
    update(time: number, darkness: number) {
      sea.normalMap!.offset.set(time * 0.012, time * 0.007);
      sea.color.copy(seaDay).lerp(seaNight, darkness);
      stillWater.normalMap!.offset.set(time * 0.004, time * 0.003);
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          (Array.isArray(object.material) ? object.material : [object.material]).forEach((m: Material) => m.dispose());
        }
      });
      bayGeometry.dispose();
    },
  };
}
