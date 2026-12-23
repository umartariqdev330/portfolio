import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Collider } from "@/features/world/exploration-motion";
import type { Landmark } from "./layout";
import { makeConcrete, makeWood } from "./textures";

/* ───────────── Content types shared with the HUD ───────────── */

export type Exhibit = {
  id: string;
  kicker: string;
  title: string;
  meta?: string;
  body?: string[];
  bullets?: string[];
  tags?: string[];
  image?: string;
  stat?: { value: string; label: string };
  links?: { label: string; href: string }[];
  /** Opens the building's full portfolio panel. */
  panel?: Landmark["id"];
};

export type QuizQuestion = { q: string; options: string[]; answer: number; note?: string };
export type Activity =
  | { kind: "quiz"; id: string; title: string; intro: string; questions: QuizQuestion[] }
  | { kind: "typing"; id: string; title: string; intro: string; texts: string[] }
  | { kind: "memory"; id: string; title: string; intro: string; pairs: { a: string; b: string }[] };

export type Book = { title: string; body: string };

/* ───────────── Board textures ───────────── */

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export type BoardSpec = {
  kicker?: string;
  title: string;
  meta?: string;
  lines?: string[];
  tags?: string[];
  accent: string;
  theme?: "dark" | "light";
  image?: string;
  stat?: { value: string; label: string };
};

const FONT = "Inter, 'Segoe UI', system-ui, sans-serif";

/** A display board drawn to a canvas; images are drawn in when they finish loading. */
export function makeBoard(spec: BoardSpec, width = 1024, height = 640): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const dark = spec.theme !== "light";

  function draw(image?: HTMLImageElement) {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, dark ? "#121c26" : "#fbfaf7");
    bg.addColorStop(1, dark ? "#0b1219" : "#efece5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(0, 0, 12, height);
    let left = 56;
    let textWidth = width - 100;
    if (spec.image) {
      const iw = Math.round(width * 0.4);
      ctx.fillStyle = dark ? "#1b2631" : "#e2ddd3";
      ctx.fillRect(12, 0, iw, height);
      if (image) {
        const scale = Math.max(iw / image.width, height / image.height);
        const w = image.width * scale, h = image.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(12, 0, iw, height);
        ctx.clip();
        ctx.drawImage(image, 12 + (iw - w) / 2, (height - h) / 2, w, h);
        ctx.restore();
      }
      left = iw + 56;
      textWidth = width - left - 44;
    }
    let y = 66;
    if (spec.kicker) {
      ctx.fillStyle = spec.accent;
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText(spec.kicker.toUpperCase(), left, y);
      y += 22;
    }
    ctx.fillStyle = dark ? "#f4f7fa" : "#111a22";
    const titleSize = spec.title.length > 70 ? 36 : spec.title.length > 38 ? 44 : 54;
    ctx.font = `750 ${titleSize}px ${FONT}`;
    for (const line of wrap(ctx, spec.title, textWidth).slice(0, 3)) {
      y += titleSize * 1.12;
      ctx.fillText(line, left, y);
    }
    if (spec.meta) {
      y += 44;
      ctx.fillStyle = dark ? "rgba(226,234,242,0.72)" : "#4f5c66";
      ctx.font = `600 27px ${FONT}`;
      ctx.fillText(spec.meta, left, y, textWidth);
    }
    if (spec.stat) {
      y += 120;
      ctx.fillStyle = spec.accent;
      ctx.font = `800 120px ${FONT}`;
      ctx.fillText(spec.stat.value, left, y);
      y += 44;
      ctx.fillStyle = dark ? "rgba(226,234,242,0.8)" : "#4f5c66";
      ctx.font = `600 28px ${FONT}`;
      ctx.fillText(spec.stat.label, left, y, textWidth);
    }
    const tagsHeight = spec.tags?.length ? 70 : 0;
    if (spec.lines?.length) {
      y += 26;
      ctx.font = `450 26px ${FONT}`;
      ctx.fillStyle = dark ? "rgba(226,234,242,0.86)" : "#26323b";
      outer: for (const text of spec.lines) {
        const bullet = spec.lines.length > 1;
        const rows = wrap(ctx, text, textWidth - (bullet ? 28 : 0));
        for (let i = 0; i < rows.length; i++) {
          if (y + 38 > height - 30 - tagsHeight) break outer;
          y += 36;
          if (bullet && i === 0) {
            ctx.fillStyle = spec.accent;
            ctx.fillText("•", left, y);
            ctx.fillStyle = dark ? "rgba(226,234,242,0.86)" : "#26323b";
          }
          ctx.fillText(rows[i], left + (bullet ? 28 : 0), y);
        }
        y += 8;
      }
    }
    if (spec.tags?.length) {
      let x = left;
      const ty = height - 62;
      ctx.font = `600 22px ${FONT}`;
      for (const tag of spec.tags) {
        const w = ctx.measureText(tag).width + 30;
        if (x + w > width - 30) break;
        ctx.fillStyle = dark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.06)";
        ctx.beginPath();
        ctx.roundRect(x, ty, w, 38, 19);
        ctx.fill();
        ctx.fillStyle = dark ? "#dfe7ee" : "#26323b";
        ctx.fillText(tag, x + 15, ty + 27);
        x += w + 10;
      }
    }
    map.needsUpdate = true;
  }
  draw();
  if (spec.image) {
    const image = new Image();
    image.onload = () => draw(image);
    image.src = spec.image;
  }
  return map;
}

/** Large lettering for floor names on walls. */
export function makeLettering(title: string, subtitle: string, accent: string, dark = true) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = dark ? "#f4f7fa" : "#121a22";
  ctx.font = `800 92px ${FONT}`;
  ctx.fillText(title, 20, 120, 980);
  ctx.fillStyle = accent;
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(subtitle.toUpperCase(), 24, 200, 980);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/* ───────────── Style ───────────── */

export type InteriorStyle = {
  floor: "oak" | "walnut" | "terrazzo" | "epoxy" | "concrete" | "marble" | "carpet";
  floorColor: string;
  wall: string;
  ceiling: string;
  accent: string;
  wood: string;
  fabric: string;
  metal: string;
  dark: boolean;
};

export function createMaterials(style: InteriorStyle) {
  const textures: Texture[] = [];
  const floorMap = style.floor === "oak" || style.floor === "walnut" ? makeWood() : style.floor === "concrete" ? makeConcrete() : null;
  if (floorMap) {
    floorMap.repeat.set(0.35, 0.35);
    textures.push(floorMap);
  }
  const polish = { oak: 0.45, walnut: 0.4, terrazzo: 0.22, epoxy: 0.12, concrete: 0.5, marble: 0.1, carpet: 0.95 }[style.floor];
  const material = {
    floor: new MeshStandardMaterial({ color: style.floorColor, map: floorMap, roughness: polish, metalness: 0, envMapIntensity: 0.9 }),
    wall: new MeshStandardMaterial({ color: style.wall, roughness: 0.85 }),
    ceiling: new MeshStandardMaterial({ color: style.ceiling, roughness: 0.9 }),
    light: new MeshStandardMaterial({ color: "#ffffff", emissive: new Color("#fff4e2"), emissiveIntensity: 1.6 }),
    glass: new MeshStandardMaterial({ color: "#a9c7d6", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false }),
    mullion: new MeshStandardMaterial({ color: style.metal, roughness: 0.35, metalness: 0.7 }),
    accent: new MeshStandardMaterial({ color: style.accent, emissive: new Color(style.accent), emissiveIntensity: 1.1, roughness: 0.4 }),
    wood: new MeshStandardMaterial({ color: style.wood, roughness: 0.55 }),
    fabric: new MeshStandardMaterial({ color: style.fabric, roughness: 0.95 }),
    metal: new MeshStandardMaterial({ color: style.metal, roughness: 0.3, metalness: 0.8 }),
    white: new MeshStandardMaterial({ color: "#f1f1ee", roughness: 0.5 }),
    black: new MeshStandardMaterial({ color: "#16191d", roughness: 0.45 }),
    screen: new MeshStandardMaterial({ color: "#0a0f14", roughness: 0.2, emissive: new Color("#18324a"), emissiveIntensity: 0.6 }),
    leaf: new MeshStandardMaterial({ color: "#4c7f3a", roughness: 0.8 }),
    pot: new MeshStandardMaterial({ color: "#d8d2c6", roughness: 0.7 }),
    rug: new MeshStandardMaterial({ color: style.accent, roughness: 1 }),
  };
  return { material, textures };
}
export type Materials = ReturnType<typeof createMaterials>["material"];

/* ───────────── Furniture: each is built facing +z (towards its front), base at y = 0 ───────────── */

const box = (w: number, h: number, d: number, m: Material, x = 0, y = 0, z = 0) => {
  const mesh = new Mesh(new BoxGeometry(w, h, d), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
const rounded = (w: number, h: number, d: number, r: number, m: Material, x = 0, y = 0, z = 0) => {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
const cylinder = (r: number, h: number, m: Material, x = 0, y = 0, z = 0, top = r) => {
  const mesh = new Mesh(new CylinderGeometry(top, r, h, 24), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

export type Piece = { object: Object3D; w: number; d: number; h: number; solid?: boolean };

export function furniture(m: Materials) {
  const group = (...children: Object3D[]) => {
    const g = new Group();
    g.add(...children);
    return g;
  };
  return {
    desk: (w = 1.6): Piece => ({ object: group(box(w, 0.05, 0.8, m.wood, 0, 0.72), box(0.05, 0.72, 0.7, m.metal, -w / 2 + 0.1), box(0.05, 0.72, 0.7, m.metal, w / 2 - 0.1), box(0.55, 0.36, 0.03, m.screen, 0, 0.8, -0.25), box(0.08, 0.08, 0.08, m.metal, 0, 0.77, -0.28)), w, d: 0.8, h: 1.2 }),
    chair: (): Piece => ({ object: group(rounded(0.5, 0.08, 0.5, 0.03, m.fabric, 0, 0.45), rounded(0.5, 0.5, 0.07, 0.03, m.fabric, 0, 0.53, 0.22), cylinder(0.03, 0.45, m.metal)), w: 0.55, d: 0.55, h: 1, solid: false }),
    sofa: (w = 2.2): Piece => ({ object: group(rounded(w, 0.42, 0.9, 0.08, m.fabric), rounded(w, 0.5, 0.2, 0.08, m.fabric, 0, 0.35, -0.35), rounded(0.2, 0.3, 0.9, 0.06, m.fabric, -w / 2 + 0.1, 0.35), rounded(0.2, 0.3, 0.9, 0.06, m.fabric, w / 2 - 0.1, 0.35)), w, d: 0.9, h: 0.85 }),
    coffeeTable: (): Piece => ({ object: group(cylinder(0.55, 0.04, m.wood, 0, 0.4), cylinder(0.04, 0.4, m.metal)), w: 1.1, d: 1.1, h: 0.45 }),
    table: (w = 2.4, d = 1.1): Piece => ({ object: group(box(w, 0.06, d, m.wood, 0, 0.72), box(0.08, 0.72, 0.08, m.metal, -w / 2 + 0.15, 0, -d / 2 + 0.15), box(0.08, 0.72, 0.08, m.metal, w / 2 - 0.15, 0, -d / 2 + 0.15), box(0.08, 0.72, 0.08, m.metal, -w / 2 + 0.15, 0, d / 2 - 0.15), box(0.08, 0.72, 0.08, m.metal, w / 2 - 0.15, 0, d / 2 - 0.15)), w, d, h: 0.8 }),
    plant: (scale = 1): Piece => {
      const leaves = new Mesh(new SphereGeometry(0.45 * scale, 16, 12), m.leaf);
      leaves.position.y = 0.95 * scale;
      leaves.scale.set(1, 1.35, 1);
      leaves.castShadow = true;
      return { object: group(cylinder(0.26 * scale, 0.5 * scale, m.pot, 0, 0, 0, 0.3 * scale), leaves), w: 0.6 * scale, d: 0.6 * scale, h: 1.6 * scale };
    },
    shelf: (w = 2.4, h = 2.4): Piece => {
      // An open bookcase: back panel, two sides and a top, so the books are visible from the front.
      const g = group(
        box(w, h, 0.04, m.wood, 0, 0, -0.18),
        box(0.05, h, 0.4, m.wood, -w / 2 + 0.025),
        box(0.05, h, 0.4, m.wood, w / 2 - 0.025),
        box(w, 0.05, 0.4, m.wood, 0, h - 0.05),
        box(w - 0.1, h - 0.1, 0.01, m.black, 0, 0.05, -0.155),
      );
      const colors = ["#7b3f2a", "#2f4f6b", "#c49a45", "#3d6b4b", "#8a2f45", "#dcd6c8", "#40424a"];
      let k = 0;
      for (let y = 0.15; y < h - 0.4; y += 0.45) {
        g.add(box(w - 0.12, 0.03, 0.38, m.wood, 0, y, 0.02));
        for (let x = -w / 2 + 0.12; x < w / 2 - 0.15; ) {
          const bw = 0.04 + ((k * 37) % 7) * 0.012;
          const bh = 0.26 + ((k * 13) % 5) * 0.025;
          g.add(box(bw, bh, 0.28, new MeshStandardMaterial({ color: colors[k % colors.length], roughness: 0.7 }), x + bw / 2, y + 0.03, 0.05));
          x += bw + 0.01;
          k++;
        }
      }
      return { object: g, w, d: 0.45, h };
    },
    counter: (w = 4): Piece => ({ object: group(rounded(w, 1.05, 0.9, 0.06, m.white), box(w + 0.1, 0.05, 1, m.wood, 0, 1.05), box(w, 0.06, 0.02, m.accent, 0, 0.5, 0.46)), w, d: 0.9, h: 1.1 }),
    plinth: (): Piece => ({ object: group(box(0.8, 1, 0.8, m.white), box(0.82, 0.04, 0.82, m.accent, 0, 1)), w: 0.8, d: 0.8, h: 1.05 }),
    whiteboard: (w = 2.6): Piece => ({ object: group(box(w, 1.3, 0.05, m.white, 0, 0.9), box(w, 0.06, 0.12, m.metal, 0, 0.84, 0.05), box(0.06, 0.9, 0.06, m.metal, -w / 2 + 0.1), box(0.06, 0.9, 0.06, m.metal, w / 2 - 0.1)), w, d: 0.4, h: 2.2 }),
    workbench: (w = 2.4): Piece => ({ object: group(box(w, 0.08, 1, m.wood, 0, 0.9), box(w - 0.2, 0.05, 0.9, m.metal, 0, 0.25), box(0.08, 0.9, 0.08, m.metal, -w / 2 + 0.1, 0, -0.4), box(0.08, 0.9, 0.08, m.metal, w / 2 - 0.1, 0, -0.4), box(0.08, 0.9, 0.08, m.metal, -w / 2 + 0.1, 0, 0.4), box(0.08, 0.9, 0.08, m.metal, w / 2 - 0.1, 0, 0.4), box(w, 1.1, 0.05, m.black, 0, 0.98, -0.48)), w, d: 1, h: 1 }),
    printer: (): Piece => ({ object: group(box(0.8, 0.9, 0.8, m.black), box(0.7, 0.7, 0.7, m.glass, 0, 0.9), box(0.25, 0.2, 0.25, m.accent, 0, 0.95)), w: 0.8, d: 0.8, h: 1.6 }),
    server: (): Piece => {
      const g = group(box(0.7, 2.1, 0.9, m.black));
      for (let y = 0.2; y < 2; y += 0.18) g.add(box(0.5, 0.03, 0.01, m.accent, 0, y, 0.455));
      return { object: g, w: 0.7, d: 0.9, h: 2.1 };
    },
    labBench: (w = 3): Piece => ({ object: group(box(w, 0.9, 0.9, m.white), box(w + 0.05, 0.05, 0.95, m.black, 0, 0.9), cylinder(0.06, 0.25, m.glass, -0.6, 0.95), cylinder(0.08, 0.18, m.accent, 0.1, 0.95), box(0.5, 0.35, 0.4, m.metal, 0.8, 0.95)), w, d: 0.9, h: 1.2 }),
    robotArm: (): Piece => {
      const g = group(cylinder(0.35, 0.3, m.black));
      const arm = new Group();
      arm.position.y = 0.3;
      arm.name = "spin";
      const lower = box(0.18, 1.1, 0.18, m.accent, 0, 0, 0);
      const upper = box(0.14, 0.9, 0.14, m.white, 0, 0, 0);
      upper.position.set(0, 1.4, 0.3);
      upper.rotation.x = 0.8;
      arm.add(lower, upper, box(0.25, 0.25, 0.25, m.metal, 0, 1, 0));
      g.add(arm);
      return { object: g, w: 0.8, d: 0.8, h: 1.8 };
    },
    telescope: (): Piece => {
      const tube = new Mesh(new CylinderGeometry(0.14, 0.2, 1.6, 20), m.white);
      tube.position.set(0, 1.5, 0.2);
      tube.rotation.x = -0.9;
      tube.castShadow = true;
      return { object: group(cylinder(0.04, 1.1, m.metal, -0.25, 0, -0.1), cylinder(0.04, 1.1, m.metal, 0.25, 0, -0.1), cylinder(0.04, 1.1, m.metal, 0, 0, 0.25), tube), w: 0.8, d: 0.8, h: 1.8 };
    },
    binoculars: (): Piece => ({ object: group(cylinder(0.06, 1.1, m.metal), box(0.5, 0.22, 0.3, m.black, 0, 1.1), cylinder(0.08, 0.05, m.accent, 0, 1.33)), w: 0.5, d: 0.5, h: 1.4 }),
    kiosk: (): Piece => {
      const screen = box(0.75, 1.1, 0.08, m.screen, 0, 0.75);
      screen.rotation.x = -0.18;
      return { object: group(box(0.5, 0.06, 0.4, m.metal), box(0.12, 0.8, 0.12, m.metal), screen, box(0.78, 0.04, 0.1, m.accent, 0, 1.86)), w: 0.8, d: 0.5, h: 1.9 };
    },
    beanbag: (): Piece => {
      const bag = new Mesh(new SphereGeometry(0.45, 18, 12), m.fabric);
      bag.scale.set(1, 0.6, 1);
      bag.position.y = 0.27;
      bag.castShadow = true;
      return { object: group(bag), w: 0.9, d: 0.9, h: 0.55 };
    },
    rug: (w = 3, d = 2): Piece => {
      const rug = new Mesh(new PlaneGeometry(w, d), m.rug);
      rug.rotation.x = -Math.PI / 2;
      rug.position.y = 0.012;
      rug.receiveShadow = true;
      return { object: group(rug), w, d, h: 0, solid: false };
    },
    pingPong: (): Piece => ({ object: group(box(2.74, 0.04, 1.52, new MeshStandardMaterial({ color: "#1f5a8a", roughness: 0.5 }), 0, 0.72), box(0.03, 0.16, 1.6, m.white, 0, 0.76), box(1.8, 0.72, 0.05, m.metal, 0, 0, 0)), w: 2.74, d: 1.52, h: 0.8 }),
    piano: (): Piece => ({ object: group(rounded(1.5, 1.0, 0.6, 0.04, m.black, 0, 0.0), box(1.4, 0.04, 0.25, m.white, 0, 0.72, 0.38)), w: 1.5, d: 0.9, h: 1 }),
    dish: (): Piece => {
      const bowl = new Mesh(new SphereGeometry(1.1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), m.white);
      bowl.rotation.x = Math.PI * 0.75;
      bowl.position.set(0, 1.9, 0);
      bowl.castShadow = true;
      const ring = new Mesh(new TorusGeometry(0.75, 0.03, 8, 40), m.accent);
      ring.position.set(0, 1.55, 0.35);
      ring.rotation.x = Math.PI * 0.25;
      return { object: group(cylinder(0.12, 1.5, m.metal), bowl, ring), w: 1.6, d: 1.6, h: 2.6 };
    },
    hologram: (accent: string): Piece => {
      const beam = new Mesh(new CylinderGeometry(0.5, 0.7, 2, 24, 1, true), new MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.12, side: DoubleSide, depthWrite: false }));
      beam.position.y = 1.2;
      const orb = new Mesh(new SphereGeometry(0.35, 24, 16), new MeshStandardMaterial({ color: accent, emissive: new Color(accent), emissiveIntensity: 2, wireframe: true }));
      orb.position.y = 1.5;
      orb.name = "spin";
      return { object: group(cylinder(0.75, 0.2, m.black), new Mesh(new RingGeometry(0.5, 0.62, 40).rotateX(-Math.PI / 2).translate(0, 0.21, 0), m.accent), beam, orb), w: 1.5, d: 1.5, h: 2.2 };
    },
  };
}

export const disposeTree = (root: Object3D) =>
  root.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      const list = (Array.isArray(object.material) ? object.material : [object.material]) as MeshStandardMaterial[];
      list.forEach((material) => {
        material.map?.dispose();
        material.emissiveMap?.dispose();
        material.dispose();
      });
    }
    if (object instanceof PointLight) object.dispose();
  });

export type { Collider };
