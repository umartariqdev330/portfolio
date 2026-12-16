import { CanvasTexture } from "three";
import type { Diagram } from "@/types";
import type { Station } from "./exploration-types";

function fitLines(ctx: CanvasRenderingContext2D, text: string, max: number, count: number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const current = lines.at(-1);
    if (current && ctx.measureText(`${current} ${word}`).width <= max) {
      lines[lines.length - 1] = `${current} ${word}`;
    } else if (lines.length < count) {
      lines.push(word);
    } else {
      lines[lines.length - 1] += "…";
      break;
    }
  }
  return lines;
}

function diagramCanvas(
  ctx: CanvasRenderingContext2D,
  { stages }: Diagram,
  top: number,
  bottom: number,
  colors: { body: string; border: string; tile: string },
) {
  const visible = stages.slice(0, 5).map((nodes) => nodes.slice(0, 3));
  if (!visible.length || visible.some((nodes) => nodes.length === 0) || bottom - top < 54) return;

  const span = 672 / visible.length;
  const nodeWidth = Math.min(210, span - 24);
  const nodeHeight = Math.min(
    52,
    (bottom - top) / Math.max(...visible.map((nodes) => nodes.length)) - 8,
  );
  if (nodeHeight < 23) return;
  const centers = visible.map((nodes, column) =>
    nodes.map((node, row) => ({
      label: node.label,
      x: 48 + (column + 0.5) * span,
      y: top + (row + 0.5) * ((bottom - top) / nodes.length),
    })),
  );

  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 3;
  centers.slice(1).forEach((column, index) => {
    const previous = centers[index];
    column.forEach(({ x, y }, row) => {
      const sources = column.length === previous.length ? [previous[row]] : previous;
      sources.forEach((from) => {
        const left = from.x + nodeWidth / 2;
        const right = x - nodeWidth / 2;
        const middle = (left + right) / 2;
        ctx.beginPath();
        ctx.moveTo(left, from.y);
        ctx.bezierCurveTo(middle, from.y, middle, y, right, y);
        ctx.moveTo(right - 7, y - 5);
        ctx.lineTo(right, y);
        ctx.lineTo(right - 7, y + 5);
        ctx.stroke();
      });
    });
  });

  ctx.font = "600 20px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const node of centers.flat()) {
    ctx.beginPath();
    ctx.roundRect(node.x - nodeWidth / 2, node.y - nodeHeight / 2, nodeWidth, nodeHeight, 8);
    ctx.fillStyle = colors.tile;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors.body;
    ctx.fillText(node.label, node.x, node.y, nodeWidth - 14);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

export function exhibitTexture(
  title: string,
  exhibit: NonNullable<Station["exhibit"]>,
  aspectRatio: number,
  accent: string,
  dark: boolean,
) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  const width = 768;
  const height = Math.max(256, Math.round(width / aspectRatio));
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ctx = context;

  const colors = dark
    ? {
        background: "#182f2b",
        heading: "#f4edd7",
        body: "#d7e3cf",
        border: "#80ad96",
        tile: "#27473e",
      }
    : {
        background: "#f7eedc",
        heading: "#243c34",
        body: "#3c554b",
        border: "#9baf94",
        tile: "#e3e9d7",
      };
  const texture = new CanvasTexture(canvas);

  function draw(photo?: HTMLImageElement) {
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 15, height);
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 22, width - 55, height - 44);

    const textWidth = photo ? 355 : 670;
    ctx.fillStyle = colors.body;
    ctx.font = "600 23px monospace";
    const kicker = exhibit.kicker?.toUpperCase();
    if (kicker) ctx.fillText(kicker, 48, 60, textWidth);

    const size = title.length > 64 ? 39 : title.length > 40 ? 49 : 61;
    ctx.font = `500 ${size}px Georgia, serif`;
    ctx.fillStyle = colors.heading;
    const titleLines = fitLines(ctx, title, textWidth, 2);
    const titleLine = size * 1.03;
    titleLines.forEach((line, index) =>
      ctx.fillText(line, 48, 81 + size * 0.83 + index * titleLine, textWidth),
    );
    let cursor = 90 + size * 0.83 + (titleLines.length - 1) * titleLine;

    if (exhibit.caption && cursor < height - 66) {
      ctx.font = "500 30px Arial, sans-serif";
      ctx.fillStyle = colors.body;
      const captions = fitLines(ctx, exhibit.caption, textWidth, height - cursor > 144 ? 2 : 1);
      cursor += 34;
      captions.forEach((line, i) => ctx.fillText(line, 48, cursor + i * 35, textWidth));
      cursor += (captions.length - 1) * 35;
    }

    if (photo) {
      const bound = { x: 429, y: 43, w: 285, h: height - 86 };
      const scale = Math.min(bound.w / photo.naturalWidth, bound.h / photo.naturalHeight);
      const sw = photo.naturalWidth * scale;
      const sh = photo.naturalHeight * scale;
      ctx.drawImage(photo, bound.x + (bound.w - sw) / 2, bound.y + (bound.h - sh) / 2, sw, sh);
    } else if (exhibit.diagram) {
      diagramCanvas(ctx, exhibit.diagram, cursor + 18, height - 38, colors);
    } else if (exhibit.labels?.length && cursor < height - 83) {
      ctx.font = "600 23px Arial, sans-serif";
      let x = 48;
      let y = cursor + 31;
      for (const label of exhibit.labels.slice(0, 5)) {
        const length = Math.min(290, ctx.measureText(label).width + 26);
        if (x + length > width - 48) {
          x = 48;
          y += 41;
        }
        if (y + 35 > height - 32) break;
        ctx.fillStyle = colors.tile;
        ctx.beginPath();
        ctx.roundRect(x, y, length, 35, 6);
        ctx.fill();
        ctx.fillStyle = colors.body;
        ctx.fillText(label, x + 13, y + 25, length - 26);
        x += length + 9;
      }
    }
    texture.needsUpdate = true;
  }

  draw();
  if (exhibit.image?.src.startsWith("/") && !exhibit.image.src.startsWith("//")) {
    const photo = new Image();
    photo.onload = () => draw(photo);
    texture.addEventListener("dispose", () => {
      photo.onload = null;
    });
    photo.src = exhibit.image.src;
  }
  return texture;
}
