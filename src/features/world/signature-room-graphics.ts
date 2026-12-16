import { CanvasTexture } from "three";
import { locations } from "./locations";

export type TimelineEntry = { period: string; title: string; detail: string };

function board(height: number) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#f5ebd5";
  context.fillRect(0, 0, 1024, height);
  context.strokeStyle = "#bba986";
  context.lineWidth = 2;
  context.strokeRect(16, 16, 992, height - 32);
  return { canvas, context };
}

function heading(ctx: CanvasRenderingContext2D, title: string, kicker: string, accent: string) {
  ctx.fillStyle = accent;
  ctx.fillRect(33, 36, 8, 100);
  ctx.fillStyle = "#355446";
  ctx.font = "600 24px monospace";
  ctx.fillText(kicker, 60, 65, 860);
  ctx.fillStyle = "#243a32";
  ctx.font = "500 56px Georgia";
  ctx.fillText(title, 60, 125, 880);
}

export function campusDirectoryTexture(accent: string) {
  const surface = board(436);
  if (!surface) return null;
  const { canvas, context: ctx } = surface;
  heading(ctx, "Campus directory", "WELCOME PAVILION", accent);
  const plot = { x: 57, y: 156, width: 417, height: 245 };
  ctx.fillStyle = "#d9dec6";
  ctx.fillRect(plot.x, plot.y, plot.width, plot.height);
  ctx.strokeStyle = "#f9f2de";
  ctx.lineWidth = 12;
  ctx.strokeRect(plot.x + 32, plot.y + 41, plot.width - 64, plot.height - 69);
  ctx.beginPath();
  ctx.moveTo(plot.x + 30, plot.y + 111);
  ctx.lineTo(plot.x + plot.width - 29, plot.y + 111);
  ctx.moveTo(plot.x + plot.width / 2, plot.y + 42);
  ctx.lineTo(plot.x + plot.width / 2, plot.y + plot.height - 8);
  ctx.stroke();
  ctx.font = "700 17px monospace";
  for (const [index, location] of locations.entries()) {
    const [x, z] = location.location;
    const px = plot.x + plot.width * (0.5 + x / 15);
    const py = plot.y + 31 + (z + 4) * 23.5;
    ctx.fillStyle = location.color;
    ctx.beginPath();
    ctx.roundRect(px - 17, py - 13, 34, 26, 5);
    ctx.fill();
    if (location.id === "about") {
      ctx.strokeStyle = "#30463a";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = "#192b24";
    ctx.fillText(String(index + 1), px - 5, py + 6);
    const keyY = plot.y + 20 + index * 33.5;
    ctx.fillStyle = location.color;
    ctx.fillRect(520, keyY - 17, 21, 21);
    ctx.fillStyle = "#192b24";
    ctx.fillText(String(index + 1), 526, keyY);
    ctx.font = "600 25px Arial";
    ctx.fillText(location.name, 556, keyY, 421);
    ctx.font = "700 17px monospace";
  }
  ctx.fillStyle = "#355446";
  ctx.fillText("N", plot.x + plot.width - 29, plot.y + 29);
  return new CanvasTexture(canvas);
}

function writeTitle(ctx: CanvasRenderingContext2D, title: string, x: number, maxWidth: number) {
  ctx.font = "600 27px Georgia";
  const lines: string[] = [];
  for (const word of title.split(/\s+/)) {
    const previous = lines.at(-1);
    if (previous && ctx.measureText(`${previous} ${word}`).width <= maxWidth) {
      lines[lines.length - 1] = `${previous} ${word}`;
    } else {
      lines.push(word);
    }
  }
  lines.slice(0, 3).forEach((line, index) => ctx.fillText(line, x, 260 + index * 31, maxWidth));
}

export function timelineTexture(
  title: string,
  kicker: string,
  entries: readonly TimelineEntry[],
  accent: string,
) {
  const surface = board(436);
  if (!surface || !entries.length) return null;
  const { canvas, context: ctx } = surface;
  heading(ctx, title, kicker, accent);
  const spacing = 900 / entries.length;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 208);
  ctx.lineTo(958, 208);
  ctx.stroke();
  entries.forEach((entry, index) => {
    const x = 65 + index * spacing;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + 4, 208, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#365246";
    ctx.font = "600 19px monospace";
    ctx.fillText(entry.period, x, 180, spacing - 17);
    ctx.fillStyle = "#243a32";
    writeTitle(ctx, entry.title, x, spacing - 22);
    ctx.fillStyle = "#4d6458";
    ctx.font = "600 23px Arial";
    ctx.fillText(entry.detail, x, 370, spacing - 22);
  });
  return new CanvasTexture(canvas);
}
