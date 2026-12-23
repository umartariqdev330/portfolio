import {
  BoxGeometry,
  CanvasTexture,
  LinearSRGBColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";
import type { Facade } from "./layout";

/** Deterministic random so the city looks the same on every visit. */
export function seeded(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

let anisotropy = 4;
export function setAnisotropy(value: number) {
  anisotropy = Math.max(1, Math.min(value, 8));
}

function texture(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void, color = true): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, size);
  const map = new CanvasTexture(canvas);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = color ? SRGBColorSpace : LinearSRGBColorSpace;
  map.anisotropy = anisotropy;
  map.needsUpdate = true;
  return map;
}

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, palette: string[], min: number, max: number, seed: number) {
  const random = seeded(seed);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = palette[Math.floor(random() * palette.length)];
    ctx.globalAlpha = 0.25 + random() * 0.55;
    const r = min + random() * (max - min);
    ctx.fillRect(random() * size, random() * size, r, r);
  }
  ctx.globalAlpha = 1;
}

/** Soft low-frequency blotches that break up tiling. */
function blotches(ctx: CanvasRenderingContext2D, size: number, count: number, colors: string[], seed: number) {
  const random = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = random() * size, y = random() * size, r = size * (0.08 + random() * 0.22);
    for (const [dx, dy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
      const gradient = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gradient.addColorStop(0, colors[i % colors.length]);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
}

export const makeGrass = () =>
  texture(512, (ctx, s) => {
    ctx.fillStyle = "#4d7a35";
    ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 14, ["rgba(96,140,58,0.55)", "rgba(58,96,40,0.5)", "rgba(120,150,70,0.35)"], 3);
    const random = seeded(11);
    for (let i = 0; i < 9000; i++) {
      const x = random() * s, y = random() * s, len = 2 + random() * 5;
      const g = 90 + random() * 80;
      ctx.strokeStyle = `rgba(${40 + random() * 40},${g},${30 + random() * 25},${0.35 + random() * 0.4})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 2, y - len);
      ctx.stroke();
    }
  });

export const makePaving = () =>
  texture(512, (ctx, s) => {
    ctx.fillStyle = "#c9c5bc";
    ctx.fillRect(0, 0, s, s);
    const random = seeded(5);
    const tile = s / 4;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const shade = 192 + random() * 22;
        ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 9})`;
        ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
      }
    speckle(ctx, s, 6000, ["#a8a49b", "#dcd8cf", "#b9b4aa"], 1, 2.5, 7);
    blotches(ctx, s, 6, ["rgba(120,115,105,0.12)", "rgba(255,255,250,0.1)"], 9);
    ctx.fillStyle = "#8f8b83";
    for (let i = 0; i <= 4; i++) {
      ctx.fillRect(0, i * tile - 2, s, 3);
      ctx.fillRect(i * tile - 2, 0, 3, s);
    }
  });

export const makeAsphalt = () =>
  texture(512, (ctx, s) => {
    ctx.fillStyle = "#3a3d42";
    ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 10, ["rgba(20,22,25,0.35)", "rgba(90,92,96,0.2)"], 13);
    speckle(ctx, s, 14000, ["#55585d", "#2a2c30", "#6b6d71", "#45474b"], 1, 2.2, 17);
  });

export const makeConcrete = () =>
  texture(512, (ctx, s) => {
    ctx.fillStyle = "#d4d0c8";
    ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 12, ["rgba(150,145,135,0.18)", "rgba(255,255,250,0.15)"], 19);
    speckle(ctx, s, 5000, ["#bdb8ae", "#e4e0d8", "#a9a49a"], 1, 2, 23);
  });

export const makeWood = () =>
  texture(256, (ctx, s) => {
    const random = seeded(29);
    const plank = s / 8;
    for (let i = 0; i < 8; i++) {
      const tone = 120 + random() * 40;
      ctx.fillStyle = `rgb(${tone + 30},${tone - 5},${tone - 45})`;
      ctx.fillRect(0, i * plank, s, plank);
      ctx.strokeStyle = "rgba(60,35,20,0.25)";
      for (let k = 0; k < 6; k++) {
        ctx.beginPath();
        const y = i * plank + random() * plank;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(s * 0.3, y + 2, s * 0.6, y - 2, s, y + 1);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(40,25,15,0.6)";
      ctx.fillRect(0, i * plank, s, 2);
    }
  });

/** Tileable normal map for the bay made from integer-frequency waves. */
export const makeWaterNormals = () =>
  texture(
    256,
    (ctx, s) => {
      const image = ctx.createImageData(s, s);
      const waves = [
        [3, 1, 0.9, 0.3], [1, 4, 0.7, 1.7], [5, -2, 0.45, 2.4], [-2, 6, 0.4, 4.1],
        [7, 3, 0.25, 0.9], [-6, 5, 0.22, 5.2], [9, -7, 0.15, 3.3], [11, 4, 0.12, 1.1],
      ];
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          let dx = 0, dy = 0;
          for (const [fx, fy, a, p] of waves) {
            const phase = ((fx * x + fy * y) / s) * Math.PI * 2 + p;
            const c = Math.cos(phase) * a;
            dx += c * fx;
            dy += c * fy;
          }
          const nx = -dx * 0.06, ny = -dy * 0.06, nz = 1;
          const len = Math.hypot(nx, ny, nz);
          const i = (y * s + x) * 4;
          image.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
          image.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
          image.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
          image.data[i + 3] = 255;
        }
      ctx.putImageData(image, 0, 0);
    },
    false,
  );

/** One facade tile covers 4 bays (2 m each) by 4 floors (3.6 m each). */
export const FACADE_TILE = { width: 8, height: 14.4 };

type FacadeSet = { map: Texture; emissive: Texture; surface: Texture };

/**
 * A facade style as three textures: colour, lit windows for the night, and a
 * roughness (green) / metalness (blue) map so glass reflects the sky and walls do not.
 */
export function makeFacade(style: Facade, seed: number): FacadeSet {
  const s = 512;
  const bay = s / 4;
  const floor = s / 4;
  const random = seeded(seed);
  const lit = Array.from({ length: 16 }, () => random() < 0.5);
  const warmth = Array.from({ length: 16 }, () => random());

  // Window rectangle inside each bay/floor cell, as fractions.
  const spec = {
    glass: { wall: "#7f8c96", glass: ["#5f86a3", "#6f97b3", "#55798f"], win: [0.04, 0.0, 0.96, 0.78], mull: "#2c3238" },
    ribbon: { wall: "#e9e7e1", glass: ["#3f5566", "#4a6273", "#38505f"], win: [0.0, 0.28, 1.0, 0.86], mull: "#5e676e" },
    stone: { wall: "#cdbfa8", glass: ["#3b4a55", "#435463", "#34424c"], win: [0.24, 0.2, 0.76, 0.84], mull: "#8a7c66" },
    dark: { wall: "#1e2429", glass: ["#26333d", "#2c3b46", "#223039"], win: [0.03, 0.04, 0.97, 0.94], mull: "#11161a" },
    warm: { wall: "#b98a6a", glass: ["#41525e", "#4b5d69", "#3a4954"], win: [0.12, 0.18, 0.88, 0.88], mull: "#6b4f3c" },
  }[style];

  const cells = (draw: (x: number, y: number, index: number, w: [number, number, number, number]) => void) => {
    for (let fy = 0; fy < 4; fy++)
      for (let bx = 0; bx < 4; bx++) {
        const [a, b, c, d] = spec.win;
        draw(bx * bay, fy * floor, fy * 4 + bx, [bx * bay + a * bay, fy * floor + b * floor, (c - a) * bay, (d - b) * floor]);
      }
  };

  const map = texture(s, (ctx) => {
    ctx.fillStyle = spec.wall;
    ctx.fillRect(0, 0, s, s);
    if (style !== "glass" && style !== "dark") speckle(ctx, s, 3000, ["rgba(0,0,0,0.08)", "rgba(255,255,255,0.12)"], 1, 2, seed + 1);
    cells((_, __, index, [x, y, w, h]) => {
      const gradient = ctx.createLinearGradient(x, y, x + w, y + h);
      gradient.addColorStop(0, spec.glass[index % 3]);
      gradient.addColorStop(1, spec.glass[(index + 1) % 3]);
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, w, h);
      // Interior hint: blinds at varying heights.
      ctx.fillStyle = "rgba(220,225,228,0.18)";
      ctx.fillRect(x, y, w, h * (0.1 + warmth[index] * 0.25));
      ctx.strokeStyle = spec.mull;
      ctx.lineWidth = style === "glass" || style === "dark" ? 4 : 5;
      ctx.strokeRect(x, y, w, h);
      if (style === "glass" || style === "dark") {
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w / 2, y + h);
        ctx.stroke();
      }
    });
    if (style === "glass") {
      // Spandrel band at each slab edge.
      ctx.fillStyle = "#3a434b";
      for (let fy = 0; fy < 4; fy++) ctx.fillRect(0, fy * floor + floor * 0.78, s, floor * 0.22);
    }
  });

  const emissive = texture(s, (ctx) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, s, s);
    cells((_, __, index, [x, y, w, h]) => {
      if (!lit[index]) return;
      const tone = warmth[index];
      ctx.fillStyle = tone > 0.7 ? "#cfe6ff" : tone > 0.35 ? "#ffd9a0" : "#ffc27a";
      ctx.globalAlpha = 0.55 + tone * 0.45;
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      ctx.globalAlpha = 1;
    });
  });

  const surface = texture(
    s,
    (ctx) => {
      // G = roughness, B = metalness.
      const wallRough = style === "glass" || style === "dark" ? 120 : 220;
      ctx.fillStyle = `rgb(0,${wallRough},${style === "glass" || style === "dark" ? 120 : 0})`;
      ctx.fillRect(0, 0, s, s);
      cells((_, __, ___, [x, y, w, h]) => {
        ctx.fillStyle = "rgb(0,18,210)";
        ctx.fillRect(x, y, w, h);
      });
    },
    false,
  );
  return { map, emissive, surface };
}

/**
 * A box whose UVs are in facade tiles, so one material wraps buildings of any size
 * without stretching. Groups: 0..1 sides (±x), 2 top, 3 bottom, 4..5 sides (±z).
 */
export function facadeBox(width: number, height: number, depth: number, tileW = FACADE_TILE.width, tileH = FACADE_TILE.height) {
  const geometry = new BoxGeometry(width, height, depth);
  const uv = geometry.attributes.uv;
  const faces = [
    [depth, height], [depth, height],
    [width, depth], [width, depth],
    [width, height], [width, height],
  ];
  for (let face = 0; face < 6; face++) {
    const [fw, fh] = faces[face];
    for (let v = 0; v < 4; v++) {
      const index = face * 4 + v;
      uv.setXY(index, uv.getX(index) * (fw / tileW), uv.getY(index) * (fh / tileH));
    }
  }
  uv.needsUpdate = true;
  return geometry;
}

/** Text sign rendered to a texture. */
export function makeSign(title: string, subtitle: string, accent: string, width = 1024, height = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0e161b";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 14, height);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${Math.round(height * 0.34)}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillText(title, 56, height * 0.4, width - 90);
  ctx.fillStyle = accent;
  ctx.font = `600 ${Math.round(height * 0.15)}px ui-monospace, Consolas, monospace`;
  ctx.fillText(subtitle.toUpperCase(), 58, height * 0.76, width - 90);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = anisotropy;
  return map;
}
