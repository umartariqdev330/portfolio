import { CanvasTexture, SRGBColorSpace } from "three";

export const campusSign = {
  green: "#28473b",
  border: "#9eaa8f",
  parchment: "#f1e7ce",
  brass: "#dec08b",
  sage: "#d0d7bd",
};

export function drawCampusMonogram(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  // Canvas lettering follows the supplied MUT mark so small outdoor signs need no image fetch.
  context.save();
  context.translate(x, y);
  context.scale(size / 514, size / 514);
  context.fillStyle = campusSign.parchment;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(215, 132);
  context.lineTo(427, 0);
  context.lineTo(427, 86);
  context.lineTo(215, 219);
  context.lineTo(70, 129);
  context.lineTo(70, 381);
  context.lineTo(0, 337);
  context.closePath();
  context.moveTo(100, 191);
  context.lineTo(170, 235);
  context.lineTo(170, 366);
  context.lineTo(237, 421);
  context.lineTo(237, 498);
  context.lineTo(100, 405);
  context.closePath();
  context.moveTo(355, 174);
  context.lineTo(514, 75);
  context.lineTo(514, 161);
  context.lineTo(428, 215);
  context.lineTo(428, 407);
  context.lineTo(355, 452);
  context.closePath();
  context.fill();
  context.fillStyle = campusSign.brass;
  context.beginPath();
  context.moveTo(255, 239);
  context.lineTo(328, 193);
  context.lineTo(328, 387);
  context.quadraticCurveTo(328, 474, 237, 498);
  context.lineTo(237, 421);
  context.quadraticCurveTo(255, 411, 255, 390);
  context.closePath();
  context.fill();
  context.restore();
}

export function createCampusSign(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Campus signage requires a drawing context");
  context.fillStyle = campusSign.green;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = campusSign.border;
  context.lineWidth = 2;
  context.strokeRect(12, 12, width - 24, height - 24);
  draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
