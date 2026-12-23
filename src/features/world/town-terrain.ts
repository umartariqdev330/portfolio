import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute,
  Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry,
} from "three";
import { seededRandom } from "@/components/three/random";
import type { Collider, Point } from "./exploration-motion";
import { townBuildingApproach, townBuildings } from "./town-buildings";
import { townStops } from "./town-stops";
import {
  bicycleRacks, bridgeCrossings, distanceToRoad, districtAt, lakeDistance, lakeShape, shuttleStops, townBounds,
  townGroundHeight, townRoads, townTerrainHeight, waterColliders,
} from "./town-map-data";

type Part = [x: number, y: number, z: number, sx: number, sy: number, sz: number, rotation?: number, color?: string];
type Surface = { vertices: number[]; colors: number[]; index: number[] };
const makeSurface = (): Surface => ({ vertices: [], colors: [], index: [] });

const dark = new Color("#58795f");
const grass = new Color("#8fb26c");
const stone = new Color("#c9c4b8");
const shore = new Color("#b8b292");
const shade = new Color();

function surfaceMesh(surface: Surface, material: MeshStandardMaterial) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(surface.vertices, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(surface.colors, 3));
  geometry.setIndex(surface.index);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

function strip(surface: Surface, from: Point, to: Point, width: number, lift: number, tint: string, offset = 0) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  const steps = Math.ceil(length / 1.55);
  const color = shade.set(tint);
  const start = surface.vertices.length / 3;
  for (let index = 0; index <= steps; index++) {
    const t = index / steps;
    for (const sign of [-1, 1]) {
      const lateral = sign * width / 2 + offset;
      const x = from.x + t * dx + lateral * (-dz / length);
      const z = from.z + t * dz + lateral * (dx / length);
      surface.vertices.push(x, townGroundHeight(x, z) + lift, z);
      surface.colors.push(color.r, color.g, color.b);
    }
    if (index) {
      const a = start + (index - 1) * 2;
      surface.index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
}

function terrainTiles(group: Group) {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const tile = 54;
  const divisions = 36;
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const centerX = -108 + tile * (column + .5);
      const centerZ = -108 + tile * (row + .5);
      const geometry = new PlaneGeometry(tile, tile, divisions, divisions);
      geometry.rotateX(-Math.PI / 2);
      const vertex = geometry.attributes.position;
      const colors: number[] = [];
      for (let i = 0; i < vertex.count; i++) {
        const x = vertex.getX(i) + centerX, z = vertex.getZ(i) + centerZ;
        const height = townTerrainHeight(x, z);
        vertex.setY(i, height - .047);
        shade.copy(grass).lerp(dark, .14 + (.5 + Math.sin(x * .09 + Math.cos(z * .12)) * .5) * .31);
        const distance = lakeDistance(x, z);
        if (distance < 1.2) shade.lerp(shore, 1 - Math.max(0, (distance - .91) / .29));
        if (height > 4) shade.lerp(stone, Math.min((height - 4) * .13, .63));
        colors.push(shade.r, shade.g, shade.b);
      }
      geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      const mesh = new Mesh(geometry, material);
      mesh.position.set(centerX, 0, centerZ);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
}

export function createTownTerrain() {
  const group = new Group();
  group.name = "Town streets, waterfront and highlands";
  const surroundings = new Mesh(new PlaneGeometry(465, 465), new MeshStandardMaterial({ color: "#76975f", roughness: 1 }));
  surroundings.rotation.x = -Math.PI / 2;
  surroundings.position.set(0, -1.84, -10);
  group.add(surroundings);
  terrainTiles(group);
  const roads = makeSurface();
  const marks = makeSurface();
  const lampPoles: Part[] = [], lampHeads: Part[] = [], furnishings: Part[] = [], bridgeTimbers: Part[] = [];
  const colliders: Collider[] = waterColliders();
  const cameraColliders: Collider[] = [];
  const pose = new Object3D();
  const random = seededRandom(58025);

  function instances(geometry: BufferGeometry, material: MeshStandardMaterial, parts: readonly Part[], shadows = false) {
    if (!parts.length) {
      geometry.dispose();
      return null;
    }
    const batch = new InstancedMesh(geometry, material, parts.length);
    parts.forEach(([x, y, z, sx, sy, sz, rotation = 0, color], index) => {
      pose.position.set(x, y, z);
      pose.rotation.set(0, rotation, 0);
      pose.scale.set(sx, sy, sz);
      pose.updateMatrix();
      batch.setMatrixAt(index, pose.matrix);
      if (color) batch.setColorAt(index, shade.set(color));
    });
    batch.castShadow = shadows;
    batch.receiveShadow = true;
    batch.computeBoundingSphere();
    group.add(batch);
    return batch;
  }

  function lamp(x: number, z: number, rotation = 0) {
    const y = townGroundHeight(x, z);
    lampPoles.push([x, y + 1.48, z, .14, 2.96, .14, rotation], [x, y + .16, z, .34, .32, .34, rotation]);
    lampHeads.push([x, y + 2.87, z, .31, .37, .31, rotation]);
    lampPoles.push([x, y + 3.10, z, .46, .12, .46, rotation]);
  }

  for (const route of townRoads) {
    for (let j = 1; j < route.points.length; j++) {
      const from = route.points[j - 1], to = route.points[j];
      const dx = to.x - from.x, dz = to.z - from.z;
      const length = Math.hypot(dx, dz);
      const street = route.kind === "street";
      if (street) strip(roads, from, to, route.width + 2.8, .014, "#cfcbc1");
      const isBridge = route.id.endsWith("bridge");
      strip(roads, from, to, route.width, .033, street ? "#596067" : isBridge ? "#99734f" : route.kind === "trail" ? "#c3ab7a" : "#e1ded6");
      if (!street) continue;
      const segment = (at: number) => ({ x: from.x + (dx * at) / length, z: from.z + (dz * at) / length });
      for (let step = 2; step + 1.5 < length; step += 5.2) {
        strip(marks, segment(step), segment(step + 1.7), .105, .042, "#f2d68a");
      }
      for (const side of [-1, 1]) {
        strip(marks, from, to, .106, .041, "#c6cbc3", side * (route.width / 2 - .3));
        for (let step = 8 + (side > 0 ? 6 : 0); step < length - 4; step += 23) {
          const point = segment(step);
          const off = side * (route.width / 2 + 1.18);
          lamp(point.x - dz * off / length, point.z + dx * off / length);
        }
      }
    }
  }
  // A contrasting surface on the road supports the marked waterfront–technology cycling route.
  strip(roads, { x: -65.5, z: -25 }, { x: -65.5, z: 30 }, 1.15, .048, "#849a88");
  strip(roads, { x: 57.6, z: -24 }, { x: 57.6, z: 28 }, 1.15, .048, "#849a88");
  for (const {x,z,rotation} of [{x:-68,z:8,rotation:0},{x:60,z:-2,rotation:0},{x:29,z:-52,rotation:0},{x:-36,z:37,rotation:Math.PI/2}]) {
    for (let i = -4; i <= 4; i++) {
      const lateral = i * .55;
      const xx = x + Math.cos(rotation) * lateral, zz = z + Math.sin(rotation) * lateral;
      furnishings.push([xx, townGroundHeight(xx, zz) + .053, zz, .27, .023, 1.65, -rotation, "#eee6cb"]);
    }
  }

  for (const { x, z } of shuttleStops) {
    const y = townGroundHeight(x, z);
    furnishings.push([x, y + .045, z, 2.6, .10, 1.75, 0, "#d2bd97"]);
    furnishings.push([x + .86, y + .84, z + .33, .11, 1.67, .11, 0, "#375d55"]);
    furnishings.push([x + .86, y + 1.72, z + .33, .47, .55, .12, 0, "#31594e"]);
    furnishings.push([x + .86, y + 1.73, z + .405, .28, .30, .025, 0, "#e7d8a7"]);
  }
  for (const { x, z } of bicycleRacks) {
    const y = townGroundHeight(x, z);
    for (const offset of [-1.03, -.53, .03]) {
      for (const side of [-.39, .39]) {
        furnishings.push([x + offset, y + .34, z + side, .09, .68, .09, 0, "#445d53"]);
      }
      furnishings.push([x + offset, y + .66, z, .09, .1, .83, 0, "#445d53"]);
    }
  }

  for (const x of bridgeCrossings) {
    for (let z = 38; z <= 60; z += .58) {
      bridgeTimbers.push([x, townGroundHeight(x, z) + .035, z, 4.30, .10, .48, 0, z % 2 > 1 ? "#ab8360" : "#926848"]);
    }
    for (const side of [-2.19, 2.19]) {
      for (let z = 39; z <= 58.1; z += 2.35) {
        const y = townGroundHeight(x, z);
        bridgeTimbers.push([x + side, y + .48, z, .12, 1.03, .14, 0, "#645749"]);
        bridgeTimbers.push([x + side, y + .76, z + .90, .13, .16, 2.55, 0, "#986f51"]);
      }
    }
  }

  for (const x of [-81, -56, -47, -37]) {
    const bank = x === -56 ? 39.1 : 37.5;
    const floor = townGroundHeight(x, bank - 1.5);
    bridgeTimbers.push([x, floor + .05, bank - 1.52, 2.55, .11, 2.65, 0, "#be9873"]);
    if (x === -56) {
      for (let z = bank - 1.0; z <= bank + 2.45; z += .44) {
        bridgeTimbers.push([x, .10, z, 2.96, .13, .4, 0, "#9c7857"]);
      }
      for (const side of [-1.34, 1.34]) {
        bridgeTimbers.push([x + side, -.59, bank + 2.05, .18, 1.55, .18, 0, "#6c5442"]);
      }
    }
  }

  group.add(surfaceMesh(roads, new MeshStandardMaterial({ vertexColors: true, roughness: .9 })));
  group.add(surfaceMesh(marks, new MeshStandardMaterial({ vertexColors: true, roughness: .94 })));
  instances(new BoxGeometry(), new MeshStandardMaterial({ vertexColors: false, roughness: .83 }), bridgeTimbers);
  instances(new BoxGeometry(), new MeshStandardMaterial({ roughness: .9 }), furnishings);
  instances(new BoxGeometry(), new MeshStandardMaterial({ color: "#2b333a", roughness: .5, metalness: .35 }), lampPoles);
  const glow = new MeshStandardMaterial({ color: "#dbc38d", emissive: "#ffc582", emissiveIntensity: .13 });
  instances(new BoxGeometry(), glow, lampHeads);

  const ripples: Part[] = [];
  const rocks: Part[] = [];
  const water = makeSurface();
  const waterY = -.59;
  const rays = 84, rings = 10;
  const centerTint = new Color("#2c7889"), edgeTint = new Color("#5b9ea3");
  for (let i = 0; i <= rings; i++) {
    for (let ray = 0; ray <= rays; ray++) {
      const heading = (ray / rays) * Math.PI * 2;
      const u = (i / rings) * 1.015;
      const x = lakeShape.x + Math.cos(heading) * u * lakeShape.rx;
      const z = lakeShape.z + Math.sin(heading) * u * lakeShape.rz + Math.sin((x - lakeShape.x) / 13) * 1.1;
      water.vertices.push(x, waterY, z);
      shade.copy(centerTint).lerp(edgeTint, Math.pow(u, 4));
      water.colors.push(shade.r, shade.g, shade.b);
      if (i && ray) {
        const a = (i - 1) * (rays + 1) + ray - 1, b = a + rays + 1;
        water.index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const waterMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: .29, metalness: .15, envMapIntensity: .3 });
  group.add(surfaceMesh(water, waterMaterial));
  for (let i = 0; i < 61; i++) {
    const x = -86 + random() * 53, z = 40 + random() * 17;
    const r = lakeDistance(x, z);
    if (r < .77) ripples.push([x, waterY + .016, z, .45 + random() * 2.65, .014, .024 + random() * .075, (random() - .5) * .24]);
    if (r > .82 && r < 1.16 && distanceToRoad(x, z) > .65) {
      const y = townTerrainHeight(x, z);
      rocks.push([x, y + .11, z, .26 + random(), .23 + random() * .37, .25 + random(), random() * 6.2, "#8d8a6b"]);
    }
  }
  const rippleMaterial = new MeshStandardMaterial({ color: "#bed5af", emissive: "#718b76", emissiveIntensity: .17, transparent: true, opacity: .47, depthWrite: false });
  const waterLines = instances(new BoxGeometry(), rippleMaterial, ripples);

  // A modest stone spillway and animated sheets sit at the foot of the western embankment.
  for (let i = 0; i < 19; i++) {
    const dx = random() * 5, z = 45 + random() * 5;
    rocks.push([-91 + dx, Math.max(-.2, 1.9 - dx * .48) + random() * .55, z, 1 + random(), .8 + random() * 1.4, .65 + random(), random(), "#81846a"]);
  }
  const whitewater = new MeshStandardMaterial({ color: "#c8dfbc", emissive: "#a0c4ad", emissiveIntensity: .18, transparent: true, opacity: .82 });
  const fall = instances(new BoxGeometry(), whitewater, [
    [-87.35, .48, 46.1, .085, 2.2, .68, .04], [-87.13, .37, 46.76, .077, 1.94, .50, .01],
    [-87.10, .60, 47.23, .094, 2.34, .43, .01], [-86.86, .37, 47.66, .118, 1.75, .47, .02],
    [-86.82, waterY+.06, 46.85, 1.8, .07, 2.16, .08],
  ]);

  const trunks: Part[] = [], crowns: Part[] = [], needles: Part[] = [];
  const treeColors = ["#6b8054", "#779663", "#547c68", "#9a9c5e", "#618771"];
  const entryViews = townBuildings.filter((building) => "public" in building).map((building) => {
    const approach = townBuildingApproach(building);
    return { x: approach.x + Math.sign(approach.x - building.x) * 3.7, z: approach.z + Math.sign(approach.z - building.z) * 3.7 };
  });
  for (let i = 0; i < 610; i++) {
    const x = townBounds.minX + 2 + random() * 196, z = townBounds.minZ + 2 + random() * 150;
    if ((Math.abs(x) < 39 && z > -32 && z < 40) || lakeDistance(x, z) < 1.05 || distanceToRoad(x, z) < 2.05) continue;
    if (townBuildings.some((building) => Math.abs(building.x - x) < building.width / 2 + 2.6 && Math.abs(building.z - z) < building.depth / 2 + 2.6)) continue;
    if (entryViews.some((view) => Math.hypot(x - view.x, z - view.z) < 4.6)) continue;
    if (townStops.some((stop) => Math.hypot(x - stop.x, z - stop.z) < (stopsWithCourts.has(stop.id) ? 13.3 : 4.2))) continue;
    if (shuttleStops.some((stop) => Math.hypot(x - stop.x, z - stop.z) < 3.2)) continue;
    const district = districtAt({ x, z });
    if (district !== "mountain" && district !== "waterfront" && random() > .46) continue;
    const y = townTerrainHeight(x, z), tall = 2.85 + random() * (district === "mountain" ? 4.0 : 2.0);
    const color = treeColors[i % treeColors.length];
    trunks.push([x, y + tall * .37, z, .23, tall * .74, .23, 0, "#735f47"]);
    if (district === "mountain" || i % 6 === 0) {
      needles.push([x, y + tall * .70, z, tall * .31, tall * .58, tall * .31, i * 1.6, color]);
      needles.push([x, y + tall, z, tall * .237, tall * .58, tall * .237, i * 1.6, color]);
    } else {
      crowns.push([x, y + tall * .82, z, tall * .32, tall * .40, tall * .30, i * 1.6, color]);
      if (i % 3 === 0) crowns.push([x + tall * .19, y + tall * .66, z + .37, tall * .25, tall * .29, tall * .24, i, color]);
    }
    colliders.push({ minX: x - .17, maxX: x + .17, minZ: z - .17, maxZ: z + .17, height: y + tall * .55 });
    const crown = tall * .31;
    cameraColliders.push({ minX: x - crown, maxX: x + crown, minZ: z - crown, maxZ: z + crown,
      bottom: y + tall * .47, height: y + tall * 1.27 });
  }

  const ridges: Part[] = [];
  for (let i = 0; i < 25; i++) {
    const bearing = (i / 25) * Math.PI * 2, radius = 136 + random() * 40;
    ridges.push([Math.sin(bearing) * radius, -4, Math.cos(bearing) * radius - 12, 28 + random() * 39, 16 + random() * 27, 28 + random() * 30, bearing, i % 3 === 0 ? "#92a48d" : "#849c89"]);
  }
  const natural = new MeshStandardMaterial({ roughness: 1 });
  instances(new ConeGeometry(1, 1, 6), natural, ridges);
  instances(new CylinderGeometry(.54, .95, 1, 6), natural, trunks);
  instances(new IcosahedronGeometry(1, 0), natural, [...crowns, ...rocks]);
  instances(new ConeGeometry(1, 1, 6), natural, needles);

  return {
    group, colliders, cameraColliders,
    animate(time: number, darkness: number, actor: Point, reduced: boolean) {
      const nearLake = Math.hypot(actor.x - lakeShape.x, actor.z - lakeShape.z) < 72;
      if (waterLines) {
        waterLines.visible = nearLake;
        if (nearLake && !reduced) waterLines.position.x = Math.sin(time * .65) * .21;
      }
      if (fall && nearLake && !reduced) fall.position.y = Math.sin(time * 11) * .055;
      rippleMaterial.opacity = (.37 + (reduced ? 0 : Math.sin(time * 1.17) * .08)) * (1 - darkness * .48);
      glow.emissiveIntensity = .08 + darkness * 1.35;
    },
  };
}

const stopsWithCourts = new Set(["basketball", "football"]);
