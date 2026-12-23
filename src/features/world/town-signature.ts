import {
  AdditiveBlending,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import type { Point } from "./exploration-motion";

type Floor = (x: number, z: number) => number;

/** Ten insight orbs, one or two per district, placed on walkable roads and paths. */
export const insightSpots: readonly (Point & { district: string })[] = [
  { x: 15, z: 37, district: "plaza" },
  { x: -22, z: 37, district: "plaza" },
  { x: -68, z: -8, district: "tech" },
  { x: -82, z: -27, district: "tech" },
  { x: 2, z: -54, district: "academic" },
  { x: -19, z: -45, district: "academic" },
  { x: 76, z: -2, district: "business" },
  { x: 62, z: 62, district: "recreation" },
  { x: -42, z: 50, district: "waterfront" },
  { x: 86, z: -50, district: "mountain" },
];

/** The Neural Core floats over the eastern half of the plaza pond. */
export const neuralCore = { x: 4.2, z: 2.6 } as const;

const cyan = new Color("#5ee7ff");
const violet = new Color("#9b8cff");
const gold = new Color("#ffd27a");

function beamGeometry(height: number, radius: number) {
  const geometry = new CylinderGeometry(radius, radius * 0.35, height, 24, 1, true);
  geometry.translate(0, height / 2, 0);
  // Fade the beam towards its top with a vertex alpha ramp written into the colour attribute.
  const position = geometry.attributes.position;
  const colors: number[] = [];
  for (let index = 0; index < position.count; index++) {
    const t = position.getY(index) / height;
    const fade = Math.pow(1 - t, 1.6);
    colors.push(fade, fade, fade);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

function createCore(ground: Floor, at: Point) {
  const group = new Group();
  group.name = "Neural Core";
  const base = ground(at.x, at.z);
  group.position.set(at.x, base, at.z);
  // Scaled so it reads as the plaza's landmark from the entrance gate.
  group.scale.setScalar(1.55);

  const plinthMaterial = new MeshStandardMaterial({ color: "#1d252c", roughness: 0.35, metalness: 0.6 });
  const plinth = new Mesh(new CylinderGeometry(1.25, 1.45, 0.42, 40), plinthMaterial);
  plinth.position.y = 0.21;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const glowRing = new Mesh(
    new RingGeometry(1.02, 1.16, 64),
    new MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0.9, side: DoubleSide }),
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.43;
  const pad = new Mesh(
    new CircleGeometry(1.0, 48),
    new MeshBasicMaterial({ color: "#0f3a46", transparent: true, opacity: 0.85 }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.425;

  const beam = new Mesh(
    beamGeometry(5.6, 0.55),
    new MeshBasicMaterial({
      color: cyan,
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  beam.position.y = 0.43;

  const hover = new Group();
  hover.position.y = 3.15;
  const heartMaterial = new MeshStandardMaterial({
    color: "#0d2b35",
    emissive: cyan,
    emissiveIntensity: 1.1,
    roughness: 0.25,
    metalness: 0.2,
    flatShading: true,
  });
  const heart = new Mesh(new IcosahedronGeometry(0.62, 1), heartMaterial);
  const lattice = new LineSegments(
    new EdgesGeometry(new IcosahedronGeometry(1.02, 1)),
    new LineBasicMaterial({ color: cyan, transparent: true, opacity: 0.75 }),
  );
  const ringMaterial = new MeshStandardMaterial({
    color: "#10161b",
    emissive: violet,
    emissiveIntensity: 1.4,
    roughness: 0.3,
    metalness: 0.5,
  });
  const rings = [1.45, 1.75, 2.05].map((radius, index) => {
    const ring = new Mesh(new TorusGeometry(radius, 0.028, 8, 96), index === 1 ? heartMaterial : ringMaterial);
    ring.rotation.set(Math.PI / 2 + index * 0.55, index * 0.8, 0);
    return ring;
  });

  // Orbiting "neurons" around the core.
  const nodeCount = 28;
  const nodes = new InstancedMesh(
    new SphereGeometry(0.07, 10, 8),
    new MeshBasicMaterial({ color: gold }),
    nodeCount,
  );
  const orbit = Array.from({ length: nodeCount }, (_, index) => ({
    radius: 1.25 + (index % 4) * 0.28,
    tilt: (index * 2.399) % Math.PI,
    speed: 0.35 + (index % 5) * 0.09,
    phase: index * 1.7,
  }));
  hover.add(heart, lattice, ...rings, nodes);
  group.add(plinth, pad, glowRing, beam, hover);

  const dummy = new Object3D();
  return {
    group,
    update(time: number, darkness: number) {
      hover.position.y = 3.15 + Math.sin(time * 1.1) * 0.12;
      heart.rotation.set(time * 0.35, time * 0.5, 0);
      lattice.rotation.set(-time * 0.18, -time * 0.24, time * 0.1);
      rings.forEach((ring, index) => {
        ring.rotation.z = time * (0.22 + index * 0.12) * (index % 2 ? -1 : 1);
      });
      for (let index = 0; index < nodeCount; index++) {
        const { radius, tilt, speed, phase } = orbit[index];
        const angle = time * speed + phase;
        dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * Math.sin(tilt), Math.sin(angle) * radius * Math.cos(tilt));
        dummy.updateMatrix();
        nodes.setMatrixAt(index, dummy.matrix);
      }
      nodes.instanceMatrix.needsUpdate = true;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
      heartMaterial.emissiveIntensity = 0.9 + darkness * 1.4 + pulse * 0.35;
      ringMaterial.emissiveIntensity = 1.1 + darkness * 1.2;
      (beam.material as MeshBasicMaterial).opacity = 0.12 + darkness * 0.3 + pulse * 0.05;
      (glowRing.material as MeshBasicMaterial).opacity = 0.65 + pulse * 0.3;
    },
  };
}

function createOrb(ground: Floor, spot: Point) {
  const group = new Group();
  group.position.set(spot.x, ground(spot.x, spot.z), spot.z);
  const material = new MeshStandardMaterial({
    color: "#12303a",
    emissive: cyan,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    flatShading: true,
  });
  const gem = new Mesh(new OctahedronGeometry(0.34, 0), material);
  const halo = new Mesh(
    new TorusGeometry(0.55, 0.02, 6, 48),
    new MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.9 }),
  );
  const marker = new Mesh(
    new RingGeometry(0.5, 0.62, 40),
    new MeshBasicMaterial({ color: cyan, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.06;
  const beam = new Mesh(
    beamGeometry(7.5, 0.16),
    new MeshBasicMaterial({
      color: cyan,
      vertexColors: true,
      transparent: true,
      opacity: 0.35,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  const floating = new Group();
  floating.add(gem, halo);
  floating.position.y = 1.25;
  group.add(marker, beam, floating);
  return { group, gem, halo, floating, beam, material, collectedAt: -1 };
}

/**
 * Signature additions to the town: the Neural Core sculpture and the Insight Hunt orbs.
 * `update` reports the index of an orb the avatar has just walked into.
 */
export function createTownSignature(
  ground: Floor,
  collected: readonly number[],
  layout: { spots: readonly Point[]; core: Point } = { spots: insightSpots, core: neuralCore },
) {
  const group = new Group();
  group.name = "Neural Core and Insight Hunt";
  const core = createCore(ground, layout.core);
  const orbs = layout.spots.map((spot) => createOrb(ground, spot));
  orbs.forEach((orb, index) => {
    if (collected.includes(index)) orb.group.visible = false;
  });
  group.add(core.group, ...orbs.map(({ group: orbGroup }) => orbGroup));
  let time = 0;

  return {
    group,
    collect(indices: readonly number[]) {
      orbs.forEach((orb, index) => {
        const taken = indices.includes(index);
        orb.group.visible = !taken;
        orb.collectedAt = taken ? Math.max(orb.collectedAt, 0) : -1;
      });
    },
    update(delta: number, actor: Point, darkness: number, still: boolean, canCollect: boolean): number | null {
      if (!still) time += delta;
      core.update(time, darkness);
      let found: number | null = null;
      orbs.forEach((orb, index) => {
        if (!orb.group.visible) return;
        if (orb.collectedAt > 0) {
          // Collection burst: rise, spin and shrink away.
          const t = Math.min((time - orb.collectedAt) / 0.7, 1);
          orb.floating.position.y = 1.25 + t * 1.6;
          orb.floating.scale.setScalar(1 - t);
          orb.floating.rotation.y += delta * 12;
          (orb.beam.material as MeshBasicMaterial).opacity = 0.35 * (1 - t);
          if (t >= 1) orb.group.visible = false;
          return;
        }
        orb.floating.position.y = 1.25 + Math.sin(time * 1.8 + index) * 0.14;
        orb.gem.rotation.y = time * 1.4 + index;
        orb.halo.rotation.set(Math.PI / 2 + Math.sin(time + index) * 0.4, time * 0.8, 0);
        orb.material.emissiveIntensity = 1.3 + darkness * 1.2 + Math.sin(time * 3 + index) * 0.25;
        if (canCollect && orb.collectedAt < 0 && Math.hypot(actor.x - orb.group.position.x, actor.z - orb.group.position.z) < 1.5) {
          orb.collectedAt = Math.max(time, 0.0001);
          found = index;
        }
      });
      return found;
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh || object instanceof LineSegments || object instanceof InstancedMesh) {
          (object.geometry as BufferGeometry).dispose();
          const material = object.material;
          (Array.isArray(material) ? material : [material]).forEach((entry) => entry.dispose());
        }
      });
    },
  };
}
