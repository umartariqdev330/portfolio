import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { landmarks, towers, type Facade, type Landmark } from "./layout";
import { facadeBox, makeConcrete, makeFacade, makeSign, seeded } from "./textures";

type Kit = ReturnType<typeof createKit>;

function createKit() {
  const facades = {} as Record<Facade, MeshStandardMaterial>;
  (["glass", "ribbon", "stone", "dark", "warm"] as Facade[]).forEach((style, index) => {
    const set = makeFacade(style, 101 + index * 17);
    facades[style] = new MeshStandardMaterial({
      map: set.map,
      emissiveMap: set.emissive,
      emissive: new Color("#ffffff"),
      emissiveIntensity: 0,
      roughnessMap: set.surface,
      metalnessMap: set.surface,
      roughness: 1,
      metalness: 1,
      envMapIntensity: 1.1,
    });
  });
  const concreteMap = makeConcrete();
  return {
    facades,
    roof: new MeshStandardMaterial({ color: "#8d9096", roughness: 0.9, map: concreteMap }),
    white: new MeshStandardMaterial({ color: "#eeeeea", roughness: 0.55, map: concreteMap }),
    aluminium: new MeshStandardMaterial({ color: "#c7ccd1", roughness: 0.28, metalness: 0.85 }),
    steel: new MeshStandardMaterial({ color: "#2b3137", roughness: 0.4, metalness: 0.7 }),
    tint: new MeshStandardMaterial({ color: "#1c2a33", roughness: 0.05, metalness: 0.9, envMapIntensity: 1.3 }),
    lobby: new MeshStandardMaterial({ color: "#5f7f93", roughness: 0.06, metalness: 0.6, emissive: new Color("#ffe2b8"), emissiveIntensity: 0.05 }),
    green: new MeshStandardMaterial({ color: "#4f7d3c", roughness: 0.95 }),
    accents: new Map<string, MeshStandardMaterial>(),
    signs: [] as MeshStandardMaterial[],
    beacons: [] as MeshStandardMaterial[],
  };
}

function accent(kit: Kit, color: string) {
  let material = kit.accents.get(color);
  if (!material) {
    material = new MeshStandardMaterial({ color, emissive: new Color(color), emissiveIntensity: 1, roughness: 0.4 });
    kit.accents.set(color, material);
  }
  return material;
}

function part(geometry: BufferGeometry, material: Material | Material[], x: number, y: number, z: number, shadow = true) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** A facade-wrapped volume whose base sits at y. */
function volume(kit: Kit, style: Facade, x: number, y: number, z: number, w: number, h: number, d: number, roof = kit.roof) {
  const f = kit.facades[style];
  return part(facadeBox(w, h, d), [f, f, roof, roof, f, f], x, y + h / 2, z);
}

function slabBox(material: Material, x: number, y: number, z: number, w: number, h: number, d: number, shadow = true) {
  return part(new BoxGeometry(w, h, d), material, x, y + h / 2, z, shadow);
}

/** Entrance: glass doors, a glowing threshold and a sign, all on the door face. */
function entrance(kit: Kit, landmark: Landmark, local: Group, signY: number) {
  const { door, accent: color } = landmark;
  const nx = -Math.sin(door.heading);
  const nz = Math.cos(door.heading);
  const facing = Math.atan2(nx, nz);
  const doorGroup = new Group();
  doorGroup.position.set(door.x - landmark.x + nx * 0.06, 0, door.z - landmark.z + nz * 0.06);
  doorGroup.rotation.y = facing;
  const frame = part(new BoxGeometry(3.4, 3.3, 0.12), kit.steel, 0, 1.65, 0);
  const glass = part(new BoxGeometry(3.0, 3.0, 0.14), kit.lobby, 0, 1.5, 0.01, false);
  const seam = part(new BoxGeometry(0.05, 3.0, 0.16), kit.steel, 0, 1.5, 0.02, false);
  const canopy = part(new BoxGeometry(5, 0.22, 2.6), kit.white, 0, 3.55, 1.3);
  const strip = part(new BoxGeometry(5, 0.06, 0.06), accent(kit, color), 0, 3.43, 2.58, false);
  const signMaterial = new MeshStandardMaterial({
    map: makeSign(landmark.name, landmark.tagline, color),
    emissiveMap: null,
    emissive: new Color("#ffffff"),
    emissiveIntensity: 0.15,
    roughness: 0.5,
  });
  signMaterial.emissiveMap = signMaterial.map;
  kit.signs.push(signMaterial);
  const sign = part(new PlaneGeometry(7.2, 1.8), signMaterial, 0, signY, 0.09, false);
  const threshold = part(new RingGeometry(1.1, 1.35, 48), accent(kit, color), 0, 0.085, 2.4, false);
  threshold.rotation.x = -Math.PI / 2;
  doorGroup.add(frame, glass, seam, canopy, strip, sign, threshold);
  local.add(doorGroup);
}

function welcomeCenter(kit: Kit, l: Landmark) {
  const g = new Group();
  g.add(volume(kit, "glass", 0, 0, 0, l.width, 4.2, l.depth - 1.5));
  g.add(volume(kit, "ribbon", 0, 4.2, 0, l.width, 3.4, l.depth, kit.white));
  g.add(slabBox(kit.white, 0, 7.6, 0, l.width + 2, 0.4, l.depth + 2));
  for (const [x, z] of [[-l.width / 2 + 0.4, -l.depth / 2 + 0.4], [l.width / 2 - 0.4, -l.depth / 2 + 0.4], [-l.width / 2 + 0.4, l.depth / 2 - 0.4], [l.width / 2 - 0.4, l.depth / 2 - 0.4]])
    g.add(part(new CylinderGeometry(0.18, 0.18, 4.2, 12), kit.aluminium, x, 2.1, z));
  g.add(slabBox(accent(kit, l.accent), 0, 4.15, l.depth / 2 + 0.02, l.width, 0.08, 0.06, false));
  g.add(slabBox(accent(kit, l.accent), 0, 4.15, -l.depth / 2 - 0.02, l.width, 0.08, 0.06, false));
  entrance(kit, l, g, 5.9);
  return g;
}

function academy(kit: Kit, l: Landmark) {
  const g = new Group();
  g.add(volume(kit, "stone", 0, 0, 0, l.width, 5.4, l.depth, kit.white));
  g.add(volume(kit, "ribbon", -1.5, 5.4, -1.5, l.width - 6, 9.2, l.depth - 6, kit.roof));
  // Roof garden on the podium edge.
  g.add(slabBox(kit.green, 0, 5.4, l.depth / 2 - 1.6, l.width - 0.6, 0.35, 2.6, false));
  g.add(slabBox(kit.green, l.width / 2 - 1.6, 5.4, 0, 2.6, 0.35, l.depth - 0.6, false));
  for (let i = 0; i < 9; i++) g.add(part(new BoxGeometry(0.25, 9.2, 0.6), accent(kit, l.accent), -1.5 + (i - 4) * 2.2, 10, -1.5 + (l.depth - 6) / 2 + 0.32, false));
  entrance(kit, l, g, 4.35);
  return g;
}

function careerHq(kit: Kit, l: Landmark) {
  const g = new Group();
  const stacks: [number, number, Facade][] = [[0, 0, "glass"], [1.6, -1.2, "dark"], [-1.4, 1.0, "glass"], [1.2, 1.4, "dark"]];
  stacks.forEach(([dx, dz, style], index) => {
    const full = index === 0;
    g.add(volume(kit, style, full ? 0 : dx, index * 6.6, full ? 0 : dz, full ? l.width : l.width - 4, 6.6, full ? l.depth : l.depth - 4, kit.roof));
    g.add(slabBox(kit.white, dx, index * 6.6 + 6.4, dz, l.width - 3.4, 0.35, l.depth - 3.4));
  });
  for (let i = 0; i < 5; i++) g.add(part(new BoxGeometry(0.18, 26.4, 0.5), accent(kit, l.accent), -l.width / 2 + 2.5 + i * 0.01, 13.2, -l.depth / 2 + 2 + i * 3.8, false));
  g.add(part(new BoxGeometry(5, 3.4, 4), kit.steel, 2, 26.4 + 1.7, -1));
  entrance(kit, l, g, 4.35);
  return g;
}

function innovationTower(kit: Kit, l: Landmark) {
  const g = new Group();
  g.add(volume(kit, "glass", 0, 0, 0, l.width, 8, l.depth, kit.white));
  g.add(volume(kit, "glass", 0, 8, 0, l.width - 4, 38, l.depth - 4, kit.roof));
  g.add(volume(kit, "dark", 0, 46, 0, l.width - 8, 4.5, l.depth - 8, kit.roof));
  const ring = accent(kit, l.accent);
  g.add(slabBox(ring, 0, 45.9, 0, l.width - 3.6, 0.22, l.depth - 3.6, false));
  g.add(slabBox(ring, 0, 50.3, 0, l.width - 7.6, 0.18, l.depth - 7.6, false));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(part(new BoxGeometry(0.45, 38, 0.45), kit.aluminium, sx * (l.width / 2 - 2), 27, sz * (l.depth / 2 - 2)));
  g.add(part(new CylinderGeometry(0.12, 0.3, 9, 8), kit.aluminium, 0, 55, 0));
  entrance(kit, l, g, 5.2);
  return g;
}

function researchInstitute(kit: Kit, l: Landmark) {
  const g = new Group();
  // Terraces step down towards the boulevard (west, the door side).
  g.add(volume(kit, "ribbon", 0, 0, 0, l.width, 8, l.depth, kit.white));
  g.add(volume(kit, "ribbon", 2, 8, 0, l.width - 4, 8, l.depth, kit.white));
  g.add(volume(kit, "glass", 4, 16, 0, l.width - 8, 7, l.depth - 2, kit.roof));
  g.add(slabBox(kit.green, -l.width / 2 + 1, 8, 0, 1.8, 0.3, l.depth - 0.6, false));
  for (let i = 0; i < 10; i++) g.add(part(new BoxGeometry(0.2, 7.6, 0.9), accent(kit, l.accent), -l.width / 2 - 0.25, 4, -l.depth / 2 + 1.2 + i * 2.2, false));
  const dome = part(new SphereGeometry(3.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), kit.aluminium, 6, 23, 0);
  g.add(dome);
  g.add(part(new BoxGeometry(1.2, 2.2, 0.3), kit.steel, 6, 25, -3.0));
  entrance(kit, l, g, 5.6);
  return g;
}

function makerspace(kit: Kit, l: Landmark) {
  const g = new Group();
  g.add(volume(kit, "dark", 0, 0, 0, l.width, 7, l.depth, kit.roof));
  // Sawtooth roof: alternating glazed and solid planes.
  const teeth = 6;
  const span = l.width / teeth;
  for (let i = 0; i < teeth; i++) {
    const x = -l.width / 2 + span * (i + 0.5);
    const solid = part(new BoxGeometry(span * 1.03, 0.25, l.depth), kit.white, x - span * 0.1, 8.4, 0);
    solid.rotation.z = -0.62;
    const glass = part(new BoxGeometry(0.15, 3.0, l.depth), kit.tint, x + span * 0.45, 8.5, 0);
    g.add(solid, glass);
  }
  g.add(slabBox(accent(kit, l.accent), 0, 6.9, l.depth / 2 + 0.03, l.width, 0.12, 0.06, false));
  g.add(part(new BoxGeometry(0.12, 5.6, 7), kit.steel, l.width / 2 + 0.05, 2.8, 5));
  entrance(kit, l, g, 5.3);
  return g;
}

function commTower(kit: Kit, l: Landmark) {
  const g = new Group();
  g.add(volume(kit, "glass", 0, 0, 0, l.width, 6, l.depth, kit.white));
  g.add(part(new CylinderGeometry(2.6, 3.2, 52, 32), kit.white, 0, 6 + 26, 0));
  g.add(part(new CylinderGeometry(6.6, 5.2, 7, 40), kit.tint, 0, 54.5, 0));
  g.add(part(new CylinderGeometry(7.0, 7.0, 0.5, 40), kit.white, 0, 58.25, 0));
  g.add(part(new CylinderGeometry(5.4, 6.8, 0.6, 40), kit.white, 0, 50.7, 0));
  const ring = part(new TorusGeometry(6.75, 0.1, 8, 80), accent(kit, l.accent), 0, 56.5, 0, false);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  g.add(part(new CylinderGeometry(0.15, 0.4, 16, 8), kit.aluminium, 0, 66.5, 0));
  const beacon = new MeshStandardMaterial({ color: "#ff3b3b", emissive: new Color("#ff2222"), emissiveIntensity: 2 });
  kit.beacons.push(beacon);
  g.add(part(new SphereGeometry(0.35, 12, 8), beacon, 0, 74.7, 0, false));
  entrance(kit, l, g, 4.6);
  return g;
}

const builders: Record<Landmark["id"], (kit: Kit, l: Landmark) => Group> = {
  about: welcomeCenter,
  learning: academy,
  experience: careerHq,
  projects: innovationTower,
  research: researchInstitute,
  skills: makerspace,
  contact: commTower,
};

export function createBuildings() {
  const kit = createKit();
  const group = new Group();
  group.name = "Buildings";
  for (const landmark of landmarks) {
    const building = builders[landmark.id](kit, landmark);
    building.position.set(landmark.x, 0.05, landmark.z);
    building.name = landmark.name;
    group.add(building);
  }

  // Skyline towers, merged per facade style.
  const random = seeded(404);
  const byStyle = new Map<Facade, BufferGeometry[]>();
  const roofs: BufferGeometry[] = [];
  const units: BufferGeometry[] = [];
  // Outskirts: a wider city beyond the walkable district, so the skyline reaches the horizon.
  const outskirts: { minX: number; maxX: number; minZ: number; maxZ: number; height: number; facade: Facade }[] = [];
  const styles: Facade[] = ["glass", "dark", "ribbon", "stone", "glass", "warm"];
  for (let gx = -460; gx <= 460; gx += 26) {
    for (let gz = -470; gz <= 40; gz += 26) {
      const x = gx + (random() - 0.5) * 8, z = gz + (random() - 0.5) * 8;
      if (x > -185 && x < 185 && z > -175) continue;
      if (random() > 0.5) continue;
      const distance = Math.hypot(x, z + 60);
      const downtown = Math.max(0, 1 - distance / 420);
      const height = 12 + random() * 26 + downtown * downtown * random() * 90;
      const w = 12 + random() * 10, d = 12 + random() * 10;
      outskirts.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, height, facade: styles[Math.floor(random() * styles.length)] });
    }
  }
  for (const t of [...towers, ...outskirts]) {
    const w = t.maxX - t.minX, d = t.maxZ - t.minZ;
    const x = (t.minX + t.maxX) / 2, z = (t.minZ + t.maxZ) / 2;
    const body = facadeBox(w, t.height, d);
    body.translate(x, t.height / 2, z);
    // Keep only the side groups for the facade; the roof is merged separately.
    const sides = body.toNonIndexed();
    const list = byStyle.get(t.facade) ?? [];
    list.push(sides);
    byStyle.set(t.facade, list);
    body.dispose();
    const roof = new BoxGeometry(w + 0.4, 0.6, d + 0.4);
    roof.translate(x, t.height + 0.3, z);
    roofs.push(roof.toNonIndexed());
    roof.dispose();
    for (let i = 0; i < 2 + Math.floor(random() * 3); i++) {
      const uw = 2 + random() * 3, ud = 2 + random() * 3, uh = 1.2 + random() * 2;
      const unit = new BoxGeometry(uw, uh, ud);
      unit.translate(x + (random() - 0.5) * (w - uw - 2), t.height + 0.6 + uh / 2, z + (random() - 0.5) * (d - ud - 2));
      units.push(unit.toNonIndexed());
      unit.dispose();
    }
  }
  for (const [style, list] of byStyle) {
    const mesh = new Mesh(mergeGeometries(list, false), kit.facades[style]);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    list.forEach((g) => g.dispose());
  }
  const roofMesh = new Mesh(mergeGeometries(roofs, false), kit.roof);
  const unitMesh = new Mesh(mergeGeometries(units, false), kit.steel);
  roofMesh.castShadow = unitMesh.castShadow = true;
  roofMesh.receiveShadow = unitMesh.receiveShadow = true;
  group.add(roofMesh, unitMesh);
  roofs.forEach((g) => g.dispose());
  units.forEach((g) => g.dispose());

  let blink = 0;
  return {
    group,
    update(delta: number, darkness: number) {
      blink += delta;
      for (const material of Object.values(kit.facades)) material.emissiveIntensity = darkness * 1.25;
      kit.lobby.emissiveIntensity = 0.05 + darkness * 1.1;
      for (const material of kit.accents.values()) material.emissiveIntensity = 0.7 + darkness * 2.4;
      for (const material of kit.signs) material.emissiveIntensity = 0.12 + darkness * 0.9;
      for (const material of kit.beacons) material.emissiveIntensity = Math.sin(blink * 3) > 0.2 ? 3 + darkness * 4 : 0.2;
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          const material = object.material as Material | Material[];
          (Array.isArray(material) ? material : [material]).forEach((m) => {
            const textured = m as MeshStandardMaterial;
            textured.map?.dispose();
            textured.emissiveMap?.dispose();
            textured.roughnessMap?.dispose();
            m.dispose();
          });
        }
      });
    },
  };
}
