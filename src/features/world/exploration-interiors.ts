import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SkinnedMesh,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { achievements } from "@/data/achievements";
import { education } from "@/data/education";
import { experience, getChronologicalExperience } from "@/data/experience";
import { personal, systemDiagram } from "@/data/personal";
import { research } from "@/data/research";
import { createAvatar } from "./exploration-avatar";
import { exhibitTexture } from "./exhibition-display";
import {
  campusDirectoryTexture,
  timelineTexture,
  type TimelineEntry,
} from "./signature-room-graphics";
import type { Station } from "./exploration-types";
import { locations, type LocationId } from "./locations";

type Position = { x: number; z: number };
export type InteriorCollider = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height?: number;
};
export type InteriorStation = Station;
type PlacedStation = Position & { yaw: number };

type Interior = {
  group: Group;
  colliders: InteriorCollider[];
  stations: (Position & { id: string })[];
  spawn: Position;
  exit: Position;
  bounds: InteriorCollider;
  animate: (delta: number) => void;
  dispose: () => void;
};

const rooms = {
  about: {
    width: 14,
    depth: 11,
    height: 4.6,
    accent: "#a75136",
    wall: "#edddc2",
    floor: "#cead87",
    tile: "#c19b76",
    feature: "CAMPUS RECEPTION",
    style: "reception",
  },
  projects: {
    width: 18,
    depth: 15,
    height: 5.05,
    accent: "#367c6c",
    wall: "#e2e0d0",
    floor: "#b6aea0",
    tile: "#9f9c8e",
    feature: "AI SYSTEMS EXHIBITION",
    style: "terminal",
  },
  research: {
    width: 16,
    depth: 13,
    height: 4.65,
    accent: "#44777d",
    wall: "#dce3db",
    floor: "#b6bbb1",
    tile: "#a3b0a5",
    feature: "PUBLICATIONS & EXPERIMENTS",
    style: "poster",
  },
  experience: {
    width: 17,
    depth: 12,
    height: 4.1,
    accent: "#9c6144",
    wall: "#e6d8c4",
    floor: "#ba926d",
    tile: "#a67c59",
    feature: "PROFESSIONAL TIMELINE",
    style: "office",
  },
  learning: {
    width: 17,
    depth: 13,
    height: 4.8,
    accent: "#a05f39",
    wall: "#ebddc6",
    floor: "#bda788",
    tile: "#a88f70",
    feature: "ACADEMIC ARCHIVE & TEACHING",
    style: "archive",
  },
  skills: {
    width: 17,
    depth: 15,
    height: 4.25,
    accent: "#64704a",
    wall: "#dddac6",
    floor: "#b6b2a0",
    tile: "#a4a396",
    feature: "ENGINEERING WORKBENCHES",
    style: "workbench",
  },
  contact: {
    width: 12,
    depth: 11,
    height: 4.15,
    accent: "#a66b4c",
    wall: "#e5d6c5",
    floor: "#c8a88a",
    tile: "#b48e76",
    feature: "COLLABORATION RECEPTION",
    style: "reception",
  },
} as const;

const chalk = "#f3e5cc";
const ink = "#243b34";
const wood = "#9d714f";
const darkWood = "#664937";
const brass = "#c6a36c";
const mint = "#b8ccab";
const paleGlass = "#9fbfba";

const cube = new BoxGeometry(1, 1, 1).toNonIndexed();
const cylinder = new CylinderGeometry(1, 1, 1, 20).toNonIndexed();
const globe = new SphereGeometry(1, 18, 12).toNonIndexed();
const circle = new TorusGeometry(1, 0.019, 6, 40).toNonIndexed();
const headsetBand = new TorusGeometry(1, 0.065, 5, 16, Math.PI).toNonIndexed();

function footprint(
  x: number,
  z: number,
  width: number,
  depth: number,
  height?: number,
): InteriorCollider {
  return {
    minX: x - width / 2,
    maxX: x + width / 2,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
    height,
  };
}

class Room {
  readonly group = new Group();
  readonly colliders: InteriorCollider[] = [];
  readonly approaches: InteriorCollider[] = [];
  private readonly pieces: BufferGeometry[] = [];
  private readonly lights: BufferGeometry[] = [];
  private readonly signGeometries: PlaneGeometry[] = [];
  private readonly signMaterials: MeshBasicMaterial[] = [];
  private readonly textures: Texture[] = [];
  private readonly surfaces: BufferGeometry[] = [];
  private readonly materials: Material[] = [];
  private readonly guides: ReturnType<typeof createAvatar>[] = [];

  part(
    shape: BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
    lit = false,
  ) {
    const geometry = shape.clone().deleteAttribute("uv");
    geometry.scale(w, h, d).rotateX(pitch).rotateZ(roll).rotateY(yaw).translate(x, y, z);
    const tint = new Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let offset = 0; offset < colors.length; offset += 3) {
      colors[offset] = tint.r;
      colors[offset + 1] = tint.g;
      colors[offset + 2] = tint.b;
    }
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    (lit ? this.lights : this.pieces).push(geometry);
  }

  box(color: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    this.part(cube, color, x, y, z, w, h, d, 0, yaw);
  }

  lamp(color: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    this.part(cube, color, x, y, z, w, h, d, 0, yaw, 0, true);
  }

  clear(x: number, z: number, width: number, depth: number) {
    const next = footprint(x, z, width + 0.48, depth + 0.48);
    return ![...this.colliders, ...this.approaches].some(
      (item) =>
        item.maxX > next.minX &&
        item.minX < next.maxX &&
        item.maxZ > next.minZ &&
        item.minZ < next.maxZ,
    );
  }

  block(x: number, z: number, width: number, depth: number, height: number) {
    this.colliders.push(footprint(x, z, width, depth, height));
  }

  plane(
    map: Texture,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    yaw = 0,
    transparent = false,
  ) {
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 2;
    const geometry = new PlaneGeometry(width, height);
    const material = new MeshBasicMaterial({
      map,
      toneMapped: false,
      transparent,
      depthWrite: !transparent,
    });
    const plane = new Mesh(geometry, material);
    plane.position.set(x, y, z);
    plane.rotation.y = yaw;
    this.group.add(plane);
    this.signGeometries.push(geometry);
    this.signMaterials.push(material);
    this.textures.push(map);
  }

  exhibit(
    station: Station,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    yaw: number,
    accent: string,
    dark = false,
  ) {
    if (!station.exhibit) return false;
    const map = exhibitTexture(
      station.sign ?? station.title,
      station.exhibit,
      width / height,
      accent,
      dark,
    );
    if (!map) return false;
    this.plane(map, x, y, z, width, height, yaw);
    return true;
  }

  guide(
    station: Station,
    guide: NonNullable<Station["guide"]>,
    place: PlacedStation,
    accent: string,
  ) {
    const { x, z, yaw } = place;
    const leftX = Math.cos(yaw);
    const leftZ = -Math.sin(yaw);
    const frontX = Math.sin(yaw);
    const frontZ = Math.cos(yaw);
    const front = (distance: number) => ({ x: x + frontX * distance, z: z + frontZ * distance });
    const uniforms = {
      clay: {
        jacket: "#a66d4e",
        jacketLight: "#d59c70",
        seams: "#724c38",
        backpack: false,
        seed: 2.8,
      },
      teal: {
        jacket: "#537e77",
        jacketLight: "#83a998",
        seams: "#3e655d",
        backpack: false,
        seed: 4.7,
      },
      slate: {
        jacket: "#4f6276",
        jacketLight: "#8193a5",
        seams: "#3b485e",
        backpack: false,
        seed: 7.4,
      },
    } as const;
    const model = createAvatar(uniforms[guide.palette]);
    model.group.name = station.title;
    model.group.position.set(x, 0.014, z);
    model.group.rotation.y = Math.PI + yaw;
    this.guides.push(model);
    this.group.add(model.group);

    this.block(x, z, 0.56, 0.52, 1.78);
    const approach = front(1.36);
    this.approaches.push(footprint(approach.x, approach.z, 1.18, 1.18));
    this.part(
      circle,
      accent,
      approach.x,
      0.027,
      approach.z,
      0.53,
      0.53,
      0.53,
      -Math.PI / 2,
      0,
      0,
      true,
    );
    const plaqueX = x + leftX * 0.93 + frontX * 0.25;
    const plaqueZ = z + leftZ * 0.93 + frontZ * 0.25;
    this.box(darkWood, plaqueX, 0.065, plaqueZ, 0.62, 0.13, 0.44, yaw);
    this.box(ink, plaqueX, 0.59, plaqueZ, 0.075, 1.05, 0.075);
    this.box(darkWood, plaqueX, 1.04, plaqueZ, 1.24, 0.51, 0.09, yaw);
    this.poster(
      station.title,
      guide.role.toUpperCase(),
      accent,
      plaqueX + frontX * 0.052,
      1.04,
      plaqueZ + frontZ * 0.052,
      1.17,
      0.45,
      yaw,
      true,
    );
    this.block(plaqueX, plaqueZ, 0.65, 0.55, 1.3);
    return { ...approach, id: station.id };
  }

  animate(delta: number) {
    for (const model of this.guides) model.animate(delta, 0, false);
  }

  poster(
    title: string,
    subtitle: string,
    accent: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    yaw = 0,
    dark = false,
  ) {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = Math.max(256, Math.round((768 * height) / width));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = dark ? ink : "#f6ebd8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 14, canvas.height);
    ctx.strokeStyle = dark ? "#719087" : "#d8c7a9";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 24, canvas.width - 54, canvas.height - 48);

    ctx.fillStyle = dark ? "#ceddcc" : ink;
    ctx.font = "600 25px monospace";
    ctx.fillText(subtitle, 48, 67, 650);

    const maxWidth = 672;
    const plaque = height / width < 0.25;
    const size = plaque ? 64 : title.length > 90 ? 39 : title.length > 54 ? 46 : 62;
    ctx.font = `500 ${size}px Georgia, serif`;
    ctx.fillStyle = dark ? "#f5ead2" : "#223a30";
    const words = plaque ? [title] : title.split(/\s+/);
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last && ctx.measureText(`${last} ${word}`).width <= maxWidth)
        lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    const lineHeight = size * 1.15;
    for (const [index, line] of lines.entries()) {
      ctx.fillText(line, 48, 91 + size + index * lineHeight, maxWidth);
    }

    this.plane(new CanvasTexture(canvas), x, y, z, width, height, yaw);
  }

  finish(id: LocationId) {
    const gallery = id === "research" || id === "projects";
    const indoorSky = new HemisphereLight(gallery ? "#edf3ea" : "#fff4e3", "#a7ada5", 1.65);
    const indoorKey = new DirectionalLight(gallery ? "#edf6e6" : "#fff0dc", 1.55);
    indoorKey.position.set(-2.8, 5, 2);
    const fill = new DirectionalLight("#d5eee5", 0.38);
    fill.position.set(4, 3, -8);
    this.group.add(indoorSky, indoorKey, fill);
    this.addContactShadows();

    for (const [pieces, lit] of [
      [this.pieces, false],
      [this.lights, true],
    ] as const) {
      if (!pieces.length) continue;
      const geometry = mergeGeometries(pieces);
      for (const piece of pieces) piece.dispose();
      if (!geometry) continue;
      const material = lit
        ? new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
      const mesh = new Mesh(geometry, material);
      mesh.receiveShadow = !lit;
      this.group.add(mesh);
      this.surfaces.push(geometry);
      this.materials.push(material);
    }
  }

  private addContactShadows() {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const radial = ctx.createRadialGradient(32, 32, 5, 32, 32, 32);
    radial.addColorStop(0, "rgba(32, 35, 27, .38)");
    radial.addColorStop(0.48, "rgba(38, 34, 24, .23)");
    radial.addColorStop(1, "rgba(38, 34, 24, 0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 64, 64);
    const patches = this.colliders
      .filter(({ height = 0 }) => height > 0.15 && height < 3)
      .map((shape) => {
        const width = shape.maxX - shape.minX;
        const depth = shape.maxZ - shape.minZ;
        return new PlaneGeometry(width * 1.6, depth * 1.9)
          .rotateX(-Math.PI / 2)
          .translate((shape.minX + shape.maxX) * 0.5, 0.019, (shape.minZ + shape.maxZ) * 0.5);
      });
    const geometry = mergeGeometries(patches);
    for (const patch of patches) patch.dispose();
    if (!geometry) return;
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const material = new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.group.add(new Mesh(geometry, material));
    this.textures.push(map);
    this.surfaces.push(geometry);
    this.materials.push(material);
  }

  dispose() {
    for (const texture of this.textures) texture.dispose();
    for (const material of [...this.materials, ...this.signMaterials]) material.dispose();
    for (const geometry of [...this.surfaces, ...this.signGeometries]) geometry.dispose();
    for (const { group } of this.guides)
      group.traverse((item) => {
        if (!(item instanceof Mesh)) return;
        if (item instanceof SkinnedMesh) item.skeleton.dispose();
        item.geometry.dispose();
        for (const material of Array.isArray(item.material) ? item.material : [item.material])
          material.dispose();
      });
    this.group.clear();
  }
}

function makeEnvelope(room: Room, id: LocationId, width: number, depth: number) {
  const spec = rooms[id];
  const half = width / 2;
  const end = depth / 2;
  const planks = id === "experience" || id === "learning";
  room.box(spec.floor, 0, -0.12, 0, width + 0.45, 0.22, depth + 0.45);
  for (let x = -half + 0.6; x < half; x += planks ? 0.39 : 1.23) {
    room.box(spec.tile, x, 0, 0, planks ? 0.014 : 0.025, 0.014, depth);
  }
  if (!planks) {
    for (let z = -end + 0.75; z < end; z += 1.24) room.box(spec.tile, 0, 0, z, width, 0.014, 0.022);
  }
  for (const side of [-1, 1]) {
    room.box(spec.wall, side * half, spec.height / 2, 0, 0.3, spec.height, depth);
    room.box(spec.accent, side * (half - 0.16), 0.56, 0, 0.11, 1.05, depth);
    room.box(wood, side * (half - 0.22), 1.13, 0, 0.09, 0.065, depth);
    room.block(side * half, 0, 0.3, depth + 0.35, spec.height);
    for (let z = -end + 1.6; z < end - 1.2; z += 3.35) {
      if (id === "skills") {
        room.box(darkWood, side * (half - 0.17), 2.65, z, 0.18, 1.54, 2.11);
        for (let slat = -0.94; slat < 1; slat += 0.22) {
          room.box("#565e4d", side * (half - 0.27), 2.65, z + slat, 0.04, 1.38, 0.065);
        }
      } else {
        sideWindow(room, side, half, z, spec.accent);
      }
      room.box(chalk, side * (half - 0.24), 2.06, z + 1.6, 0.2, 4.12, 0.15);
    }
  }
  room.box(spec.wall, 0, spec.height / 2, -end, width, spec.height, 0.3);
  room.block(0, -end, width + 0.42, 0.32, spec.height);
  room.box(spec.accent, 0, 0.57, -end + 0.18, width, 1.1, 0.08);
  room.box(wood, 0, 1.15, -end + 0.23, width, 0.07, 0.105);

  const frontWidth = (width - 2.8) / 2;
  for (const side of [-1, 1]) {
    const x = side * (1.4 + frontWidth / 2);
    room.box(spec.wall, x, 1.3, end, frontWidth, 2.6, 0.28);
    room.block(x, end, frontWidth, 0.28, 2.6);
    room.box(spec.accent, side * 1.55, 1.61, end - 0.1, 0.27, 3.22, 0.48);
  }
  room.box(wood, 0, 3.15, end - 0.05, 3.36, 0.38, 0.42);
  room.box(brass, 0, 0.013, end - 0.36, 2.78, 0.023, 0.12);
  room.box(spec.accent, 0, 0.01, end - 0.95, 2.78, 0.026, 0.78);
  room.box(wood, 0, 0.039, end + 0.06, 2.85, 0.078, 0.33);
  room.block(0, end + 0.1, 2.88, 0.24, 0.078);
  room.poster(
    "Exit to campus",
    "OUTDOOR WALK",
    spec.accent,
    0,
    3.16,
    end - 0.28,
    2.35,
    0.36,
    Math.PI,
    true,
  );

  // Leave the central roof open to the follow camera, with deep perimeter beams and overhead fixtures.
  room.box(wood, 0, spec.height - 0.2, -end + 0.2, width, 0.26, 0.5);
  for (const side of [-1, 1]) {
    room.box(wood, side * (half - 0.2), spec.height - 0.2, 0, 0.52, 0.26, depth);
    room.box(spec.accent, side * (half - 1.25), spec.height - 0.27, 0, 0.18, 0.21, depth);
  }
  for (let z = -end + 1.7; z < end - 1.4; z += 3.1) {
    room.box(wood, 0, spec.height - 0.1, z, width, 0.16, 0.12);
    room.box(ink, 0, spec.height - 0.61, z, id === "projects" ? 2.65 : 1.62, 0.14, 0.33);
    room.lamp("#ffe2a4", 0, spec.height - 0.69, z, id === "projects" ? 2.55 : 1.52, 0.035, 0.23);
    for (const x of [-0.58, 0.58]) room.box(ink, x, spec.height - 0.4, z, 0.025, 0.4, 0.025);
  }
  if (id === "about") {
    for (let layer = 0; layer < 3; layer++) {
      room.part(
        circle,
        spec.accent,
        0,
        spec.height - 0.29,
        -end + 1.1 + layer * 1.18,
        2.6,
        2.6,
        2.6,
        -Math.PI / 2,
      );
    }
  }
  if (id === "projects") {
    for (const side of [-1, 1]) {
      for (let x = 2.1; x < half - 0.5; x += 0.38) {
        room.box("#536a5c", x * side, spec.height - 0.12, 0, 0.065, 0.24, depth - 0.4);
      }
      room.lamp("#cfe3d0", side * 1.65, spec.height - 0.29, -0.4, 0.055, 0.045, depth - 1.2);
    }
  }
  if (id === "skills") {
    for (const side of [-1, 1]) {
      room.box("#727454", side * 2.28, spec.height - 0.29, 0, 0.16, 0.22, depth - 0.55);
      for (let z = -end + 1.65; z < end - 1.2; z += 2.5) {
        const x = side * 3.65;
        room.box(ink, x, spec.height - 0.53, z, 0.54, 0.31, 0.54);
        room.lamp("#f4d7a0", x, spec.height - 0.698, z, 0.42, 0.025, 0.42);
      }
    }
  }
  room.box(ink, 0, spec.height - 1.05, -end + 0.23, 7.25, 1.34, 0.2);
  const name =
    id === "about" ? personal.name : locations.find((location) => location.id === id)!.name;
  const subtitle = id === "about" ? personal.headline.toUpperCase() : spec.feature;
  room.poster(
    name,
    subtitle,
    spec.accent,
    -0.38,
    spec.height - 1.05,
    -end + 0.341,
    6.24,
    1.19,
    0,
    true,
  );
  if (typeof document !== "undefined") {
    room.box(spec.accent, 3.04, spec.height - 1.05, -end + 0.337, 0.71, 0.71, 0.046);
    const mark = new TextureLoader().load("/images/brand/mark-light.png");
    room.plane(mark, 3.04, spec.height - 1.05, -end + 0.364, 0.47, 0.456, 0, true);
  }

  const walkAccent = id === "skills" ? "#d6ad63" : id === "research" ? "#d6e0d4" : chalk;
  for (const side of [-1, 1])
    room.box(walkAccent, side * 1.36, 0.013, 0.14, 0.055, 0.017, depth - 1.1);
  const lounge = id === "experience" || id === "about" || id === "contact";
  if (lounge) room.box(spec.accent, 0, 0.009, 0.32, 5.4, 0.017, 5.55);
}

function sideWindow(room: Room, side: number, half: number, z: number, accent: string) {
  const x = side * (half - 0.175);
  room.box(accent, x, 2.64, z, 0.17, 1.68, 2.23);
  room.box(paleGlass, x - side * 0.1, 2.77, z, 0.035, 1.26, 2.03);
  room.box("#a0ae87", x - side * 0.125, 2.28, z, 0.025, 0.26, 2.03);
  room.box("#d2ddd0", x - side * 0.13, 3.14, z + 0.26, 0.023, 0.32, 1.42);
  for (const bar of [-0.66, 0, 0.66]) {
    room.box(wood, x - side * 0.16, 2.69, z + bar, 0.054, 1.49, 0.044);
  }
  room.box(chalk, x - side * 0.19, 1.79, z, 0.24, 0.1, 2.39);
}

function stationPositions(width: number, depth: number, count: number, wallStation: boolean): PlacedStation[] {
  const result: PlacedStation[] = [{ x: 0, z: 0.5, yaw: 0 }];
  const end = depth / 2;
  const half = width / 2;
  for (let z = -0.55; z >= -end + 2.1; z -= 2.85) {
    result.push({ x: -half + 1.55, z, yaw: Math.PI / 2 }, { x: half - 1.55, z, yaw: -Math.PI / 2 });
  }
  for (let x = -3.4; x > -half + 2.0; x -= 2.7) {
    result.push({ x, z: -end + 1.22, yaw: 0 }, { x: -x, z: -end + 1.22, yaw: 0 });
  }
  if (!wallStation) result.push({ x: 0, z: -end + 1.22, yaw: 0 });
  for (let z = 2.9; z <= end - 2.0; z += 2.85) {
    result.push({ x: -half + 1.55, z, yaw: Math.PI / 2 }, { x: half - 1.55, z, yaw: -Math.PI / 2 });
  }
  return result.slice(0, count);
}

const wallStations: Partial<Record<LocationId, string>> = {
  research: "research-methodology",
  experience: "career-timeline",
  learning: "academic-journey",
  skills: "architecture-builder",
};

function careerEntries(): TimelineEntry[] {
  return getChronologicalExperience().map((role) => ({
    period: role.start,
    title: role.role,
    detail: role.company,
  }));
}

function academicEntries(): TimelineEntry[] {
  const degrees = [...education].reverse().map((degree) => ({
    period: degree.period,
    title: degree.degree,
    detail: degree.status ?? degree.institution,
  }));
  const teaching = experience.find(({ role }) => role.startsWith("Lab Instructor"));
  if (teaching) {
    degrees.push({ period: teaching.start, title: teaching.role, detail: teaching.company });
  }
  return degrees;
}

function installWallStation(room: Room, id: LocationId, station: Station, end: number) {
  const { accent } = rooms[id];
  const z = -end + 0.47;
  const y = 1.67;
  const width = 4.38;
  const height = 1.84;
  const approach = { x: 0, z: z + 1.47 };
  room.box(darkWood, 0, y, z - 0.055, width + 0.16, height + 0.14, 0.19);
  room.box(accent, 0, 0.66, z - 0.06, width + 0.16, 0.095, 0.47);
  room.box(brass, 0, y + height / 2 + 0.15, z - 0.05, width + 0.27, 0.065, 0.35);
  room.lamp("#fbe4b5", 0, y + height / 2 + 0.112, z + 0.02, width, 0.026, 0.105);
  const map =
    id === "experience"
      ? timelineTexture("Career timeline", "PROFESSIONAL PRACTICE", careerEntries(), accent)
      : id === "learning"
        ? timelineTexture("Academic journey", "BAHRIA UNIVERSITY", academicEntries(), accent)
        : null;
  if (map) room.plane(map, 0, y, z + 0.047, width, height);
  else if (!room.exhibit(station, 0, y, z + 0.047, width, height, 0, accent, id === "skills")) {
    room.poster(station.sign ?? station.title, rooms[id].feature, accent, 0, y, z + 0.047, width, height);
  }
  room.block(0, z - 0.045, width + 0.17, 0.51, y + height / 2 + 0.15);
  room.approaches.push(footprint(approach.x, approach.z, 1.3, 1.22));
  room.part(circle, accent, approach.x, 0.03, approach.z, 0.61, 0.61, 0.61, -Math.PI / 2, 0, 0, true);
  return { ...approach, id: station.id };
}

function installStation(
  room: Room,
  id: LocationId,
  station: InteriorStation,
  index: number,
  place: PlacedStation,
) {
  const { x, z, yaw } = place;
  const { accent, style } = rooms[id];
  const frontX = Math.sin(yaw);
  const frontZ = Math.cos(yaw);
  const crossX = Math.cos(yaw);
  const crossZ = -Math.sin(yaw);
  const width = index ? 2.05 : 2.65;
  const poster = style === "poster";
  const dark = style === "terminal" || style === "workbench" || id === "contact";
  const trim = poster || style === "reception" || style === "office" || style === "archive" ? wood : ink;
  const near = (side: number, front: number) => ({
    x: x + crossX * side + frontX * front,
    z: z + crossZ * side + frontZ * front,
  });
  const fixture = (
    color: string,
    side: number,
    y: number,
    front: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const at = near(side, front);
    room.box(color, at.x, y, at.z, w, h, d, yaw);
  };
  fixture(dark ? "#45514a" : "#9d8c73", 0, 0.07, 0.06, width + 0.32, 0.13, 1.17);
  if (style === "reception") {
    fixture(accent, 0, 0.5, 0.04, width - 0.21, 0.82, 0.71);
    fixture(trim, 0, 0.958, 0.09, width + 0.15, 0.13, 0.82);
    if (id === "about") {
      for (let side = 0; side < width / 2 - 0.07; side += 0.11) {
        for (const mirror of [-1, 1]) fixture(chalk, side * mirror, 0.51, 0.405, 0.018, 0.54, 0.025);
      }
    } else {
      fixture(ink, 0, 0.51, 0.408, width - 0.65, 0.47, 0.044);
      fixture(brass, 0, 0.694, 0.441, width - 0.82, 0.028, 0.019);
      fixture(brass, 0, 0.326, 0.441, width - 0.82, 0.028, 0.019);
      for (const side of [-1, 1]) fixture(wood, side * (width / 2 - 0.135), 0.61, 0.11, 0.29, 1.01, 0.94);
    }
    if (!index) {
      const bell = near(-width * 0.37, 0.34);
      room.part(cylinder, darkWood, bell.x, 1.032, bell.z, 0.128, 0.036, 0.128);
      room.part(globe, brass, bell.x, 1.074, bell.z, 0.095, 0.064, 0.095);
      fixture(chalk, width * 0.34, 1.035, 0.33, 0.42, 0.023, 0.28);
    }
  } else if (style === "office" || style === "archive") {
    if (style === "office") {
      for (const side of [-1, 1]) {
        fixture(accent, side * (width / 2 - 0.27), 0.49, 0.06, 0.39, 0.74, 0.68);
        for (const y of [0.27, 0.48, 0.69]) fixture(brass, side * (width / 2 - 0.27), y, 0.414, 0.18, 0.024, 0.025);
      }
      fixture(darkWood, 0, 0.83, 0.094, width, 0.11, 0.77);
      fixture(accent, 0, 0.89, 0.17, width * 0.57, 0.025, 0.37);
    } else {
      fixture(accent, 0, 0.43, 0.035, width * 0.58, 0.64, 0.47);
      fixture(wood, 0, 0.82, 0.09, width - 0.15, 0.115, 0.62);
      fixture(brass, 0, 0.889, 0.366, width - 0.21, 0.04, 0.062);
      fixture(chalk, -0.41, 0.888, 0.16, 0.38, 0.045, 0.24);
      fixture("#e1d4b6", -0.03, 0.888, 0.16, 0.38, 0.045, 0.24);
    }
  } else if (poster) {
    for (const side of [-1, 1]) {
      fixture(accent, side * (width / 2 - 0.15), 0.72, -0.17, 0.13, 1.28, 0.31);
      fixture(brass, side * (width / 2 - 0.14), 0.13, 0.13, 0.25, 0.1, 0.68);
    }
    fixture(wood, 0, 0.83, 0.14, width, 0.1, 0.37);
    fixture(chalk, 0, 0.89, 0.19, width * 0.67, 0.028, 0.24);
  } else {
    for (const side of [-1, 1]) {
      fixture(trim, side * (width / 2 - 0.18), 0.45, 0.12, 0.11, 0.79, 0.68);
    }
    fixture(accent, 0, 0.91, 0.06, width, 0.14, 0.79);
    if (station.id === "voice-agents") {
      const mic = near(-0.91, 0.285);
      const headphones = near(0.82, 0.3);
      room.part(cylinder, ink, mic.x, 1.005, mic.z, 0.135, 0.04, 0.135);
      room.part(cylinder, darkWood, mic.x, 1.18, mic.z, 0.031, 0.35, 0.031);
      room.part(cylinder, paleGlass, mic.x, 1.37, mic.z, 0.076, 0.23, 0.076, -0.27, yaw);
      room.part(headsetBand, ink, headphones.x, 1.09, headphones.z, 0.2, 0.176, 0.17, 0, yaw);
      for (const side of [-1, 1]) fixture(darkWood, 0.82 + side * 0.185, 1.082, 0.301, 0.11, 0.12, 0.15);
      fixture(ink, 0, 1.025, 0.292, 0.86, 0.09, 0.26);
      for (let channel = -3; channel <= 3; channel++) {
        fixture(paleGlass, channel * 0.105, 1.082, 0.301, 0.053, 0.018, 0.132);
        fixture(brass, channel * 0.105, 1.108, 0.303 + (channel % 3) * 0.032, 0.072, 0.036, 0.047);
      }
      for (let sample = -9; sample <= 9; sample++) {
        const level = 0.04 + Math.abs(Math.sin(sample * 1.29) * Math.cos(sample * 0.6)) * 0.2;
        fixture("#b8cdb6", sample * 0.097, 0.72, 0.091, 0.027, level, 0.025);
      }
    } else if (station.id === "rag-systems") {
      for (const [index, shade] of [chalk, brass, paleGlass].entries()) {
        fixture(shade, -0.6 + index * 0.16, 1.017 + index * 0.045, 0.27, 0.45, 0.044, 0.24);
      }
      const records = near(0.57, 0.24);
      for (const level of [0, 1, 2]) {
        room.part(cylinder, level === 1 ? paleGlass : ink, records.x, 1.043 + level * 0.074, records.z, 0.15, 0.071, 0.15);
      }
    } else if (style === "workbench" || station.id === "agent-workflows") {
      fixture(ink, 0, 1.028, 0.27, width * 0.73, 0.06, 0.29);
      for (const [module, tint] of [paleGlass, chalk, brass].entries()) {
        const side = (module - 1) * width / 4.7;
        fixture(tint, side, 1.084, 0.249, width * 0.154, 0.064, 0.235);
        fixture(wood, side, 1.124, 0.275, 0.094, 0.02, 0.112);
      }
    } else if (station.id === "vision-workbench") {
      fixture(ink, 0.55, 1.055, 0.24, 0.48, 0.16, 0.22);
      fixture(paleGlass, 0.55, 1.05, 0.382, 0.146, 0.11, 0.045);
      fixture(chalk, -0.43, 1.02, 0.23, 0.42, 0.055, 0.28);
      fixture(accent, -0.43, 1.057, 0.23, 0.17, 0.022, 0.13);
    } else {
      fixture(ink, 0, 1.046, 0.3, 0.82, 0.06, 0.29);
      for (let key = -0.35; key < 0.36; key += 0.11)
        fixture("#96aaa0", key, 1.083, 0.31, 0.064, 0.012, 0.105);
    }
  }
  const panelHeight = poster ? 1.28 : style === "office" || style === "archive" ? 1.13 : 1.02;
  const screenY = poster ? 1.89 : id === "contact" ? 1.67 : 1.72;
  fixture(trim, 0, screenY - 0.3, -0.21, width - 0.14, 0.7, 0.1);
  fixture(accent, 0, screenY, -0.12, width + 0.05, panelHeight + 0.13, 0.19);
  const screenFront = near(0, 0);
  const label = rooms[id].feature;
  if (
    !room.exhibit(
      station,
      screenFront.x,
      screenY,
      screenFront.z,
      width - 0.08,
      panelHeight,
      yaw,
      accent,
      dark,
    )
  ) {
    room.poster(
      station.sign ?? station.title,
      label,
      accent,
      screenFront.x,
      screenY,
      screenFront.z,
      width - 0.08,
      panelHeight,
      yaw,
      dark,
    );
  }

  if (!index) {
    fixture(brass, 0, screenY + panelHeight / 2 + 0.16, -0.1, width + 0.25, 0.07, 0.29);
    const light = near(0, 0.03);
    room.lamp(
      "#f6d9ac",
      light.x,
      screenY + panelHeight / 2 + 0.12,
      light.z,
      width,
      0.024,
      0.075,
      yaw,
    );
  }
  const approach = near(0, 1.47);
  if (frontX) room.block(x, z, 1.16, width + 0.32, screenY + panelHeight / 2 + 0.2);
  else room.block(x, z, width + 0.32, 1.16, screenY + panelHeight / 2 + 0.2);
  room.approaches.push(footprint(approach.x, approach.z, 1.22, 1.22));
  room.part(
    circle,
    id === "about" || id === "contact" || id === "experience" ? "#e6bf86" : accent,
    approach.x,
    0.03,
    approach.z,
    0.61,
    0.61,
    0.61,
    -Math.PI / 2,
    0,
    0,
    true,
  );
  return { ...approach, id: station.id };
}

function tallPlant(room: Room, x: number, z: number, pot = "#9d674c") {
  if (!room.clear(x, z, 0.73, 0.73)) return;
  room.part(cylinder, pot, x, 0.24, z, 0.32, 0.48, 0.32);
  room.part(cylinder, darkWood, x, 0.48, z, 0.32, 0.075, 0.32);
  room.box("#677950", x, 0.86, z, 0.075, 0.8, 0.074);
  for (const [dx, dy, dz] of [
    [0, 1.22, 0],
    [-0.2, 1.02, 0.08],
    [0.19, 1.09, 0.06],
    [0.12, 1.31, -0.14],
  ]) {
    room.part(
      globe,
      dy > 1.15 ? "#63835a" : "#849163",
      x + dx,
      dy,
      z + dz,
      0.23,
      0.14,
      0.2,
      dz * 2,
      0,
      dx * 3,
    );
  }
  room.block(x, z, 0.7, 0.7, 1.5);
}

function bench(room: Room, x: number, z: number, width: number, upholstery: string) {
  if (!room.clear(x, z, width + 0.18, 0.78)) return;
  room.box(darkWood, x, 0.19, z, width, 0.36, 0.69);
  room.box(upholstery, x, 0.44, z, width + 0.14, 0.16, 0.77);
  room.box(upholstery, x, 0.76, z - 0.29, width + 0.14, 0.58, 0.13);
  for (const side of [-1, 1]) room.box(wood, x + side * (width / 2), 0.59, z, 0.12, 0.12, 0.78);
  room.block(x, z, width + 0.18, 0.8, 1.04);
}

function shelves(room: Room, x: number, z: number, width: number, accent: string) {
  if (!room.clear(x, z, width, 0.63)) return;
  room.box(darkWood, x, 1.28, z, width, 2.56, 0.42);
  for (let y = 0.22; y <= 2.55; y += 0.56) {
    room.box(wood, x, y, z + 0.19, width, 0.075, 0.49);
    if (y > 2.25) continue;
    for (let bin = -width / 2 + 0.13, count = 0; bin < width / 2 - 0.13; bin += 0.17, count++) {
      const height = 0.28 + (count % 4) * 0.045;
      room.box(
        [chalk, accent, paleGlass, brass, "#677357"][count % 5],
        x + bin,
        y + height / 2 + 0.04,
        z + 0.27,
        0.124,
        height,
        0.26,
      );
    }
  }
  for (const side of [-1, 1])
    room.box(wood, x + side * (width / 2 - 0.04), 1.28, z + 0.2, 0.1, 2.56, 0.5);
  room.block(x, z + 0.13, width, 0.68, 2.56);
}

function worktable(
  room: Room,
  x: number,
  z: number,
  width: number,
  depth: number,
  accent: string,
  kind: "meeting" | "research" | "workshop",
) {
  if (!room.clear(x, z, width, depth)) return;
  room.box(kind === "workshop" ? darkWood : wood, x, 0.91, z, width, 0.12, depth);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      room.box(
        ink,
        x + side * (width / 2 - 0.15),
        0.43,
        z + end * (depth / 2 - 0.14),
        0.1,
        0.86,
        0.095,
      );
    }
  }
  room.block(x, z, width, depth, 1.0);
  if (kind === "research") {
    room.box(accent, x - 0.37, 0.99, z, 1.1, 0.035, 0.79);
    room.box(chalk, x - 0.39, 1.016, z + 0.06, 0.8, 0.028, 0.55, 0.09);
    for (const offset of [-0.12, -0.03, 0.06, 0.15]) {
      room.box("#a6b4a4", x - 0.4, 1.032, z + offset, 0.52, 0.007, 0.021, 0.09);
    }
    room.box(darkWood, x + 0.62, 1.03, z, 0.62, 0.1, 0.72);
    for (const [index, shade] of [brass, paleGlass, chalk].entries()) {
      room.box(shade, x + 0.52 + index * 0.062, 1.12 + index * 0.026, z + 0.02, 0.37, 0.035, 0.51, index * 0.08);
    }
  } else if (kind === "workshop") {
    room.box(accent, x - width / 2 + 0.45, 1.15, z, 0.57, 0.36, 0.62);
    room.box(brass, x - width / 2 + 0.45, 1.36, z, 0.68, 0.13, 0.52);
    room.box("#576c60", x + 0.54, 1.01, z, 0.62, 0.06, 0.42, 0.15);
    for (const offset of [-0.21, 0, 0.21])
      room.box(chalk, x + 0.54 + offset, 1.065, z, 0.07, 0.04, 0.14, 0.15);
  } else {
    room.box(accent, x, 0.982, z, Math.max(0.6, width - 0.75), 0.035, Math.max(0.4, depth - 0.65));
    for (const side of [-1, 1]) {
      for (const end of [-0.42, 0.43]) {
        const seatZ = z + side * (depth / 2 + 0.54);
        if (!room.clear(x + end, seatZ, 0.4, 0.54)) continue;
        room.box(darkWood, x + end, 0.23, seatZ, 0.38, 0.42, 0.41);
        room.box(paleGlass, x + end, 0.47, seatZ, 0.47, 0.11, 0.51);
        room.box(accent, x + end, 0.73, seatZ + side * 0.23, 0.47, 0.49, 0.07);
        room.block(x + end, seatZ, 0.47, 0.56, 0.98);
      }
    }
  }
}

function furnish(room: Room, id: LocationId, width: number, depth: number) {
  const half = width / 2;
  const end = depth / 2;
  const { accent } = rooms[id];
  for (const side of [-1, 1]) {
    tallPlant(room, side * (half - 1), end - 0.85);
    tallPlant(room, side * (half - 0.9), -end + 0.92);
  }
  switch (id) {
    case "about": {
      bench(room, -3.6, 2.05, 1.85, mint);
      bench(room, 3.65, 2.05, 1.85, mint);
      const portraitZ = -end + 0.3;
      const portraitX = 3.22;
      room.box(darkWood, portraitX, 1.91, portraitZ - 0.055, 1.98, 2.19, 0.17);
      room.box(chalk, portraitX, 1.91, portraitZ, 1.78, 2.0, 0.13);
      if (typeof document !== "undefined") {
        const portrait = new TextureLoader().load(personal.portrait);
        room.plane(portrait, portraitX, 1.91, portraitZ + 0.075, 1.58, 1.8);
      }
      for (const side of [-1, 1]) {
        room.part(cylinder, chalk, side * 1.54, 1.6, -end + 0.6, 0.1, 3.2, 0.1);
      }
      room.box(accent, -3.37, 1.86, -end + 0.27, 2.66, 1.21, 0.11);
      const directory = campusDirectoryTexture(accent);
      if (directory) room.plane(directory, -3.37, 1.86, -end + 0.334, 2.56, 1.1);
      room.box(brass, -3.37, 1.215, -end + 0.3, 2.81, 0.06, 0.23);
      break;
    }
    case "projects": {
      bench(room, -3.95, 2.6, 1.75, "#a3b4a5");
      for (const x of [-5.1, 5.1]) {
        room.box(ink, x, 1.99, -end + 0.225, 2.1, 2.69, 0.14);
        for (let slat = -0.9; slat <= 0.9; slat += 0.15) {
          room.box(slat > 0 ? wood : accent, x + slat, 1.85, -end + 0.315, 0.063, 2.29, 0.094);
        }
        room.box(ink, x, 2.34, -end + 0.408, 2.02, 0.85, 0.08);
        room.poster(
          x < 0 ? "Retrieval & agents" : "Voice & software",
          x < 0 ? "KNOWLEDGE SYSTEMS" : "PRODUCTION SYSTEMS",
          accent,
          x,
          2.34,
          -end + 0.453,
          1.92,
          0.74,
          0,
          true,
        );
      }
      room.box(darkWood, 0, 2.2, -end + 0.24, 4.88, 2.14, 0.15);
      room.exhibit(
        {
          id: "systems-wall",
          title: "Application architecture",
          exhibit: { kicker: "SYSTEM OVERVIEW", diagram: systemDiagram },
        },
        0,
        2.2,
        -end + 0.322,
        4.75,
        2.03,
        0,
        accent,
        true,
      );
      break;
    }
    case "research": {
      worktable(room, -3.4, -2.25, 2.42, 1.45, accent, "research");
      worktable(room, 3.4, -2.25, 2.42, 1.45, accent, "research");
      shelves(room, -5.2, -end + 0.91, 2.35, accent);
      shelves(room, 5.2, -end + 0.91, 2.35, accent);
      research.slice(0, 4).forEach(({ area, status, topics }, index) => {
        const x = [-6.83, -4.74, 4.74, 6.83][index];
        room.box(accent, x, 3.04, -end + 0.235, 1.98, 0.82, 0.105);
        room.exhibit(
          { id: `paper-heading-${index}`, title: area, exhibit: { kicker: status, labels: topics } },
          x, 3.04, -end + 0.295, 1.87, 0.715, 0, accent,
        );
      });
      for (const x of [-2.36, 2.36]) room.box(ink, x, 1.98, -end + 0.26, 0.09, 3.49, 0.15);
      bench(room, 3.5, 2.8, 1.65, "#8bad9f");
      break;
    }
    case "experience": {
      worktable(room, 4.2, -2.4, 2.82, 1.42, accent, "meeting");
      worktable(room, -4.2, -2.4, 2.4, 1.18, accent, "meeting");
      bench(room, -3.55, 2.7, 2.25, "#97a58a");
      shelves(room, 4.4, -end + 0.89, 3.2, accent);
      room.box(wood, -4.4, 2.09, -end + 0.24, 2.86, 1.12, 0.13);
      room.poster(
        "Delivery & teaching",
        "CAREER MILESTONES",
        accent,
        -4.4,
        2.09,
        -end + 0.314,
        2.7,
        1.0,
      );
      room.box(chalk, -4.4, 1.45, -end + 0.31, 2.85, 0.075, 0.27);
      for (let register = 0; register < 7; register++) {
        room.box(register % 2 ? accent : darkWood, -5.46 + register * 0.18, 1.58, -end + 0.305, 0.105, 0.2, 0.19);
      }
      for (const x of [2.51, 5.95]) {
        if (!room.clear(x, -2.44, 0.2, 2.3)) continue;
        room.box(paleGlass, x, 1.55, -2.44, 0.095, 2.2, 2.3);
        for (const edge of [-1.05, 1.05]) room.box(ink, x, 1.25, -2.44 + edge, 0.18, 2.48, 0.055);
        room.block(x, -2.44, 0.2, 2.3, 2.53);
      }
      break;
    }
    case "learning": {
      shelves(room, -4.75, -end + 0.91, 4.25, accent);
      shelves(room, 4.75, -end + 0.91, 4.25, accent);
      const teaching = experience.find(({ role }) => role.startsWith("Lab Instructor"));
      if (teaching) {
        room.box(ink, 5.5, 3.4, -end + 0.23, 3.56, 1.05, 0.12);
        room.exhibit(
          {
            id: "teaching-plaque",
            title: teaching.role.split("—").at(-1)?.trim() ?? teaching.role,
            exhibit: { kicker: "TEACHING AT BAHRIA UNIVERSITY", labels: teaching.tags },
          },
          5.5, 3.4, -end + 0.297, 3.42, 0.95, 0, accent, true,
        );
      }
      room.box(darkWood, -5.5, 3.42, -end + 0.22, 3.48, 1.04, 0.14);
      room.poster("Academic archive", "DEGREES & CERTIFICATIONS", accent, -5.5, 3.42, -end + 0.298, 3.35, 0.94);
      const recognition = achievements[0];
      if (recognition?.photo) {
        room.box(brass, 3.6, 2.12, end - 0.25, 2.85, 1.7, 0.12);
        room.exhibit(
          {
            id: "recognition-wall",
            title: recognition.title,
            exhibit: {
              kicker: "ACADEMIC RECOGNITION",
              caption: recognition.context,
              image: recognition.photo,
            },
          },
          3.6,
          2.12,
          end - 0.319,
          2.73,
          1.58,
          Math.PI,
          accent,
        );
      }
      bench(room, -4.2, -2.55, 2.3, "#ad865d");
      bench(room, -4.2, 0.05, 2.3, "#ad865d");
      worktable(room, 4.2, -3.05, 2.4, 1.14, accent, "meeting");
      worktable(room, 4.2, -0.7, 2.4, 1.14, accent, "meeting");
      break;
    }
    case "skills": {
      worktable(room, -3.7, -2.2, 2.28, 1.29, accent, "workshop");
      worktable(room, 3.7, -2.2, 2.28, 1.29, accent, "workshop");
      worktable(room, 0, -3.2, 2.35, 1.34, accent, "workshop");
      for (const x of [-4.5, 4.5]) {
        room.box(ink, x, 2.05, -end + 0.19, 2.55, 1.34, 0.11);
        for (let tool = 0; tool < 8; tool++) {
          const px = x - 1.01 + tool * 0.29;
          room.box(
            brass,
            px,
            2.15 - (tool % 3) * 0.07,
            -end + 0.27,
            0.05,
            0.45 + (tool % 4) * 0.09,
            0.1,
          );
          room.box(paleGlass, px, 2.4, -end + 0.27, 0.15, 0.07, 0.1);
        }
      }
      break;
    }
    case "contact": {
      for (const side of [-1, 1]) {
        if (room.clear(side * 3.5, -4.88, 2.15, 0.72)) {
          const x = side * 3.5;
          room.box(wood, x, 0.56, -4.88, 2.15, 1.04, 0.68);
          room.box(darkWood, x, 1.09, -4.86, 2.24, 0.105, 0.78);
          for (const row of [0.31, 0.61, 0.9]) {
            for (const divider of [-0.53, 0.53]) {
              room.box(accent, x + divider, row, -4.518, 0.95, 0.235, 0.06);
              room.box(brass, x + divider, row, -4.48, 0.21, 0.027, 0.02);
            }
          }
          room.box(chalk, x, 1.155, -4.81, 0.85, 0.034, 0.32);
          room.block(x, -4.88, 2.24, 0.79, 1.16);
        }
        bench(room, side * 4.45, 1.82, 1.44, "#b68975");
      }
      room.box(darkWood, -3.65, 1.92, -end + 0.234, 2.26, 1.12, 0.115);
      room.poster("Project & research", "COLLABORATION", accent, -3.65, 1.92, -end + 0.3, 2.12, 1);
      room.box(darkWood, 3.65, 1.92, -end + 0.234, 2.26, 1.12, 0.115);
      room.poster("Employment & inquiries", "CONTACT", accent, 3.65, 1.92, -end + 0.3, 2.12, 1);
      break;
    }
  }
}

export function createInterior(id: LocationId, stations: readonly InteriorStation[]): Interior {
  const room = new Room();
  const dimensions = rooms[id];
  const width = dimensions.width;
  const depth = dimensions.depth + Math.max(0, Math.ceil((stations.length - 10) / 2)) * 3.2;
  const end = depth / 2;
  const wallStation = stations.find((station) => wallStations[id] === station.id);
  const regularStations = stations.filter((station) => !station.guide && station !== wallStation);
  const placements = stationPositions(width, depth, regularStations.length, Boolean(wallStation));
  makeEnvelope(room, id, width, depth);
  const installed = placements.map((position, index) =>
    installStation(room, id, regularStations[index], index, position),
  );
  if (wallStation) installed.push(installWallStation(room, id, wallStation, end));

  const guideSpots: Partial<Record<LocationId, PlacedStation>> = {
    about: { x: -4.15, z: 1.7, yaw: Math.PI / 4 },
    projects: { x: 3.5, z: -0.25, yaw: -0.25 },
    research: { x: -3.75, z: 0.35, yaw: 0.2 },
    experience: { x: 3.65, z: 2.1, yaw: -0.36 },
    learning: { x: -3.45, z: 2.1, yaw: 0.18 },
    skills: { x: 3.6, z: 2.65, yaw: -0.36 },
    contact: { x: -2.9, z: -2.13, yaw: 0.24 },
  };
  const guideSpot = guideSpots[id];
  const guide = stations.find((station) => station.guide);
  if (guideSpot && guide?.guide)
    installed.push(room.guide(guide, guide.guide, guideSpot, dimensions.accent));
  furnish(room, id, width, depth);
  room.finish(id);
  room.group.name = `${id}-interior`;
  return {
    group: room.group,
    colliders: room.colliders,
    stations: installed,
    spawn: { x: 0, z: end - 3.15 },
    exit: { x: 0, z: end - 0.62 },
    bounds: { minX: -width / 2, maxX: width / 2, minZ: -end, maxZ: end },
    animate: (delta) => room.animate(delta),
    dispose: () => room.dispose(),
  };
}
