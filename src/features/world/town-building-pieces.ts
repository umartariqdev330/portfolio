import {
  BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial,
  Object3D, Quaternion, Shape, SphereGeometry, Vector3,
  type BufferGeometry,
} from "three";
import { townBuildingAngle, type TownBuilding } from "./town-buildings";

type Model = "box" | "column" | "dome" | "gable" | "barrel" | "arch" | "cone";
type Layer = "body" | "window" | "detail" | "lamp";
type Triple = [number, number, number];
type Instance = { matrix: Matrix4; color: Color };
export type BuildingBatches = Map<`${Layer}/${Model}`, Instance[]>;

export const masonry = {
  lime: "#e5d8bb", cream: "#f4e5c4", buff: "#c6a685", ochre: "#b88e57", brass: "#bc9663",
  slate: "#486567", shadow: "#384e4c", glass: "#86b6b7", brightGlass: "#adc8be", blue: "#668a95",
  evergreen: "#365751", patina: "#6c956e", leaf: "#8e9c65", cedar: "#914f39", timber: "#745342",
  brick: "#ad6e55", terracotta: "#bd7959", limePink: "#d3a18d", lead: "#536969", walkway: "#ba9f79",
  darkSoil: "#68533f", amber: "#eccd83",
} as const;

type Tone = keyof typeof masonry;
const axis = new Vector3(0, 1, 0);

export class BuildingParts {
  private readonly rootMatrix: Matrix4;
  private readonly pose = new Object3D();
  private readonly turn = new Quaternion();
  private readonly vector = new Vector3();
  private readonly x: number;
  private readonly z: number;
  private readonly angle: number;

  constructor(private readonly batches: BuildingBatches, lot: TownBuilding, ground: number) {
    this.x = lot.x;
    this.z = lot.z;
    this.angle = townBuildingAngle(lot.front);
    this.rootMatrix = new Matrix4().makeRotationY(this.angle).setPosition(lot.x, ground, lot.z);
  }

  private record(model: Model, tone: Tone, layer: Layer) {
    this.pose.updateMatrix();
    const matrix = this.pose.matrix.clone().premultiply(this.rootMatrix);
    const key = `${layer}/${model}` as const;
    const instance = { matrix, color: new Color(masonry[tone]) };
    const entries = this.batches.get(key);
    if (entries) entries.push(instance);
    else this.batches.set(key, [instance]);
  }

  world(localX: number, localZ: number) {
    return {
      x: this.x + localX * Math.cos(this.angle) + localZ * Math.sin(this.angle),
      z: this.z - localX * Math.sin(this.angle) + localZ * Math.cos(this.angle),
    };
  }

  shape(model: Model, tone: Tone, x: number, y: number, z: number, w: number, h: number, d: number, rotation: Triple = [0, 0, 0], layer: Layer = "body") {
    this.pose.position.set(x, y, z);
    this.pose.scale.set(w, h, d);
    this.pose.rotation.set(...rotation);
    this.record(model, tone, layer);
  }

  box(tone: Tone, x: number, y: number, z: number, w: number, h: number, d: number, layer: Layer = "body") {
    this.shape("box", tone, x, y, z, w, h, d, [0, 0, 0], layer);
  }

  member(tone: Tone, [fromX, fromY, fromZ]: Triple, [toX, toY, toZ]: Triple, width: number, depth = width, layer: Layer = "body") {
    this.vector.set(toX - fromX, toY - fromY, toZ - fromZ);
    const length = this.vector.length();
    this.turn.setFromUnitVectors(axis, this.vector.divideScalar(length));
    this.pose.position.set((fromX + toX) / 2, (fromY + toY) / 2, (fromZ + toZ) / 2);
    this.pose.scale.set(width, length, depth);
    this.pose.quaternion.copy(this.turn);
    this.record("box", tone, layer);
  }

  window(x: number, y: number, z: number, width: number, height: number, tone: Tone = "glass", turn = 0) {
    this.shape("box", "shadow", x, y, z, width + 0.14, height + 0.15, 0.16, [0, turn, 0]);
    this.shape("box", tone, x + Math.sin(turn) * 0.09, y, z + Math.cos(turn) * 0.09, width, height, 0.055, [0, turn, 0], "window");
    this.shape("box", "brightGlass", x + Math.sin(turn) * 0.13, y + height * 0.31, z + Math.cos(turn) * 0.13, width, 0.06, 0.045, [0, turn, 0], "detail");
  }

  glazeBays(y: number, z: number, span: number, height: number, count: number, x = 0, tone: Tone = "glass") {
    for (let index = 0; index < count; index++) {
      const position = x + (index + 0.5) * span / count - span / 2;
      this.window(position, y, z, span / count * 0.79, height, tone);
    }
  }

  planter(x: number, y: number, z: number, width: number, depth: number) {
    this.box("buff", x, y + 0.21, z, width, 0.42, depth, "detail");
    for (let index = 0; index < 4; index++) {
      this.shape("dome", index % 2 ? "leaf" : "patina", x + (index / 3 - 0.5) * width * 0.72, y + 0.41, z, width * 0.29, depth * 0.4, depth * 0.72, [0, 0, 0], "detail");
    }
  }

  bench(x: number, y: number, z: number, width: number) {
    for (const side of [-1, 1]) this.box("shadow", x + side * width * 0.37, y + 0.21, z, 0.12, 0.42, 0.44, "detail");
    this.box("timber", x, y + 0.46, z, width, 0.12, 0.55, "detail");
    this.box("timber", x, y + 0.77, z - 0.23, width, 0.27, 0.10, "detail");
  }
}

function extrude(points: readonly [number, number][]) {
  const shape = new Shape();
  points.forEach(([x, y], index) => index ? shape.lineTo(x, y) : shape.moveTo(x, y));
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, { depth: 1, steps: 1, bevelEnabled: false });
  return geometry.translate(0, 0, -0.5);
}

function archOutline(): [number, number][] {
  const vertices: [number, number][] = [[-0.5, 0], [-0.5, 0.51]];
  for (let index = 0; index <= 12; index++) {
    const angle = Math.PI * (1 - index / 12);
    vertices.push([Math.cos(angle) * 0.5, 0.51 + Math.sin(angle) * 0.49]);
  }
  vertices.push([0.5, 0], [0.36, 0], [0.36, 0.51]);
  for (let index = 0; index <= 12; index++) {
    const angle = Math.PI * index / 12;
    vertices.push([Math.cos(angle) * 0.36, 0.51 + Math.sin(angle) * 0.34]);
  }
  vertices.push([-0.36, 0]);
  return vertices;
}

export function createBuildingMeshes() {
  const models: Record<Model, BufferGeometry> = {
    box: new BoxGeometry(1, 1, 1),
    column: new CylinderGeometry(0.5, 0.5, 1, 12),
    dome: new SphereGeometry(0.5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    cone: new CylinderGeometry(0, 0.5, 1, 12),
    gable: extrude([[-0.5, 0], [0.5, 0], [0, 1]]),
    barrel: extrude(Array.from({ length: 13 }, (_, index) => {
      const angle = Math.PI * index / 12;
      return [Math.cos(angle) * 0.5, Math.sin(angle)];
    })),
    arch: extrude(archOutline()),
  };
  const solid = new MeshStandardMaterial({ roughness: 0.82 });
  const glow = new MeshStandardMaterial({ color: "#f4dfbd", roughness: 0.46, emissive: "#ffc783", emissiveIntensity: 0.10 });
  const glazing = new MeshStandardMaterial({ roughness: 0.34, metalness: 0.14, emissive: "#efb77c", emissiveIntensity: 0.025 });

  function compile(batches: BuildingBatches) {
    const group = new Group();
    const near = new Group();
    const distant = new Group();
    group.add(near, distant);
    for (const [key, instances] of batches) {
      const [layer, model] = key.split("/") as [Layer, Model];
      const material = layer === "window" ? glazing : layer === "lamp" ? glow : solid;
      const mesh = new InstancedMesh(models[model], material, instances.length);
      instances.forEach(({ matrix, color }, index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, color);
      });
      mesh.computeBoundingSphere();
      mesh.receiveShadow = layer !== "lamp";
      mesh.castShadow = layer === "body";
      (layer === "detail" || layer === "lamp" ? near : distant).add(mesh);
    }
    return { group, near, distant };
  }

  function setNight(amount: number) {
    glazing.emissiveIntensity = 0.025 + amount * 0.34;
    glow.emissiveIntensity = 0.10 + amount * 1.62;
  }

  return { compile, setNight };
}
