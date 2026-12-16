import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { campusSign, createCampusSign, drawCampusMonogram } from "./exploration-brand";
import type { Collider } from "./exploration-motion";
import { BuildingParts, createBuildingMeshes, type BuildingBatches } from "./town-building-pieces";
import {
  libraryMezzanine, ridgeLookout, townBuildingAngle, townBuildingFootprint, townBuildings,
  type TownBuilding, type TownBuildingDistrict,
} from "./town-buildings";

type Parts = BuildingParts;
type Block = (x: number, z: number, width: number, depth: number, top?: number) => void;

function technicalBuilding(p: Parts, lot: TownBuilding) {
  const { width: w, depth: d, height: h, kind } = lot;
  const front = d / 2;
  if (kind === "laboratory") {
    p.box("lime", -w * 0.21, h * 0.43, 0, w * 0.54, h * 0.86, d * 0.82);
    p.box("evergreen", w * 0.24, h * 0.25, 0.05, w * 0.48, h * 0.5, d * 0.94);
    p.box("slate", w * 0.14, h * 0.57, -d * 0.29, w * 0.48, h * 0.2, d * 0.42);
    p.box("cream", -w * 0.21, h * 0.87, 0, w * 0.64, 0.29, d * 0.89);
    p.box("brass", w * 0.23, h * 0.51, 0.07, w * 0.53, 0.21, d * 0.97);
    for (const y of [h * 0.25, h * 0.52, h * 0.72]) p.glazeBays(y, d * 0.418, w * 0.45, h * 0.158, 4, -w * 0.21);
    p.glazeBays(h * 0.27, front - 0.29, w * 0.45, h * 0.26, 3, w * 0.24, "blue");
    p.box("lime", w * 0.26, h * 0.62, -d * 0.22, w * 0.2, 0.15, d * 0.31, "detail");
    for (let index = 0; index < 4; index++) {
      const z = -d * 0.38 + 0.75 * index;
      p.member("lead", [w * 0.15, h * 0.64, z], [w * 0.43, h * 0.84, z], 0.13, 0.14, "detail");
    }
    p.shape("box", "slate", -w * 0.21, h * 0.9, -d * 0.16, w * 0.42, 0.12, d * 0.42, [0.13, 0, 0], "detail");
    return;
  }
  if (kind === "studio") {
    p.box("brick", 0, h * 0.3, -0.15, w * 0.94, h * 0.6, d * 0.88);
    p.shape("barrel", "lead", 0, h * 0.6, -0.16, w * 0.87, h * 0.32, d * 0.85);
    p.box("timber", 0, h * 0.325, front - 0.39, w * 0.94, 0.46, 0.74);
    p.glazeBays(h * 0.44, front - 0.53, w * 0.75, h * 0.20, 5, 0, "brightGlass");
    p.shape("arch", "cream", 0, h * 0.55, front - 0.47, w * 0.65, h * 0.32, 0.27);
    for (let index = 0; index < 11; index++) {
      const x = (index - 5) * 0.33;
      const bar = 0.2 + 0.53 * Math.abs(Math.sin(index * 1.23));
      p.box("brass", x, h * 0.681, front - 0.31, 0.11, bar, 0.09, "detail");
    }
    return;
  }
  if (kind === "works") {
    p.box("cedar", 0, h * 0.306, -0.25, w * 0.94, h * 0.61, d * 0.93);
    for (const x of [-w / 3, 0, w / 3]) {
      p.shape("gable", "evergreen", x, h * 0.61, -0.25, w * 0.34, h * 0.32, d * 0.95);
      p.window(x, h * 0.665, front - 0.31, w * 0.2, h * 0.08, "blue");
      p.box("lead", x, h * 0.27, front - 0.58, w * 0.24, h * 0.49, 0.3);
      for (let strip = 0; strip < 9; strip++) p.box("slate", x, h * 0.14 + strip * h * 0.042, front - 0.38, w * 0.23, 0.05, 0.10, "detail");
    }
    p.box("brass", 0, h * 0.075, front - 0.31, w * 0.91, 0.09, 0.12);
    return;
  }
  if (kind === "headquarters") {
    p.box("blue", -w * 0.13, h * 0.49, -d * 0.13, w * 0.69, h * 0.98, d * 0.71);
    p.box("evergreen", w * 0.29, h * 0.32, d * 0.11, w * 0.34, h * 0.64, d * 0.73);
    for (let floor = 0; floor < 5; floor++) {
      const y = h * 0.18 + floor * h * 0.168;
      p.box("lime", -w * 0.125, y + h * 0.08, d * 0.24, w * 0.75, 0.115, 0.32);
      p.glazeBays(y, d * 0.236, w * 0.65, h * 0.124, 4, -w * 0.13, "brightGlass");
      if (floor < 3) p.glazeBays(y, front - d * 0.015, w * 0.275, h * 0.12, 2, w * 0.29);
    }
    for (const x of [-w * 0.425, -w * 0.14, w * 0.145]) p.box("cream", x, h * 0.53, d * 0.29, 0.25, h * 0.89, 0.38);
    p.box("slate", -w * 0.13, h, -d * 0.13, w * 0.74, 0.29, d * 0.77);
    p.planter(w * 0.28, h * 0.647, d * 0.31, w * 0.27, 0.9);
    return;
  }
  if (kind === "utility") {
    p.box("shadow", 0, h * 0.38, -0.11, w * 0.97, h * 0.76, d * 0.93);
    p.box("blue", 0, h * 0.54, front - 0.17, w * 0.94, 0.43, 0.18);
    for (let column = 0; column < 12; column++) {
      p.box(column % 3 ? "lead" : "lime", (column - 5.5) * w * 0.069, h * 0.37, front - 0.16, 0.23, h * 0.44, 0.25);
    }
    for (const x of [-w * 0.27, 0, w * 0.27]) {
      p.shape("column", "lead", x, h * 0.83, -d * 0.16, 1.75, 0.83, 1.75);
      p.shape("column", "cream", x, h * 0.905, -d * 0.16, 1.85, 0.12, 1.85);
      p.shape("column", "shadow", x, h * 0.92, -d * 0.16, 1.38, 0.09, 1.38);
    }
  }
}

function raisedLibrary(p: Parts, lot: TownBuilding, block: Block) {
  const { width: w, depth: d, height: h } = lot;
  const front = d / 2;
  const deck = libraryMezzanine;
  p.box("brick", 0, h * 0.39, -front + 0.20, w, h * 0.78, 0.39);
  for (const side of [-1, 1]) {
    p.box("buff", side * (w / 2 - 0.22), h * 0.385, 0, 0.44, h * 0.77, d);
    for (const z of [-3.7, -0.35, 2.75]) p.window(side * (w / 2 + 0.015), h * 0.553, z, 1.94, h * 0.43, "brightGlass", side * Math.PI / 2);
    p.shape("column", "cream", side * w * 0.43, h * 0.24, front - 0.22, 0.62, h * 0.48, 0.62);
    block(side * w * 0.43, front - 0.22, 0.6, 0.65, h * 0.52);
    block(side * (w / 2 - 0.22), 0, 0.46, d);
  }
  block(0, -front + 0.2, w, 0.44);
  p.box("brick", 0, h * 0.67, front - 0.16, w, h * 0.224, 0.34);
  p.glazeBays(h * 0.695, front + 0.035, w * 0.81, h * 0.11, 6, 0, "brightGlass");
  p.box("cream", 0, h * 0.8, 0, w * 1.045, 0.27, d * 1.065);
  p.shape("barrel", "lead", 0, h * 0.815, 0, w * 0.74, h * 0.18, d * 0.97);
  p.shape("arch", "lime", 0, 0, front - 0.065, w * 0.86, h * 0.565, 0.20);
  p.box("timber", (deck.landingLeft + deck.rampRight) / 2, deck.rise - 0.13, (deck.landingBack + deck.landingFront) / 2,
    deck.rampRight - deck.landingLeft, 0.25, deck.landingFront - deck.landingBack);
  const midpoint = (deck.rampLeft + deck.rampRight) / 2;
  const span = deck.rampRight - deck.rampLeft;
  p.member("timber", [deck.rampLeft + span * 0.5, -0.08, deck.rampStart], [midpoint, deck.rise - 0.08, deck.landingFront], span, 0.21);
  for (const x of [deck.rampLeft - 0.09, deck.rampRight + 0.09]) {
    p.member("brass", [x, 0.85, deck.rampStart], [x, deck.rise + 0.85, deck.landingFront], 0.07);
    for (let step = 0; step < 5; step++) {
      const progress = step / 4;
      const z = deck.rampStart + progress * (deck.landingFront - deck.rampStart);
      p.box("timber", x, deck.rise * progress + 0.4, z, 0.09, 0.92, 0.11);
      block(x, z, 0.1, 0.12, deck.rise * progress + 0.92);
    }
  }
  p.member("brass", [deck.landingLeft, deck.rise + 0.88, deck.landingFront + 0.07], [deck.rampLeft - 0.12, deck.rise + 0.88, deck.landingFront + 0.07], 0.09);
  // This wall runs below the handrail and leaves the ramp opening clear.
  block((deck.landingLeft + deck.rampLeft) / 2, deck.landingFront + 0.11, deck.rampLeft - deck.landingLeft - 0.2, 0.13, deck.rise + 0.85);
  for (const x of [-4.42, -1.1, 2.1]) {
    p.box("timber", x, deck.rise + 0.89, -4.94, 2.45, 1.78, 0.41);
    for (let shelf = 0; shelf < 4; shelf++) {
      for (let book = 0; book < 8; book++) {
        const shade = ["lead", "ochre", "terracotta", "evergreen", "patina"] as const;
        p.box(shade[(shelf + book) % shade.length], x + (book - 3.5) * 0.26, deck.rise + 0.35 + shelf * 0.39, -4.67,
          0.185, 0.27 + (book % 3) * 0.034, 0.30, "detail");
      }
    }
    block(x, -4.91, 2.4, 0.45);
  }
  for (const z of [-0.78, 2.63]) {
    p.box("timber", -3.5, 0.75, z, 2.6, 0.13, 1.15);
    for (const x of [-4.55, -2.45]) p.box("shadow", x, 0.33, z, 0.12, 0.64, 0.91, "detail");
    p.bench(-3.5, 0, z - 0.9, 2.15);
    block(-3.5, z - 0.28, 2.6, 1.73, 0.94);
  }
  for (const x of [-2.5, 0, 2.5]) p.shape("column", "amber", x, 3.96, front - 0.72, 0.36, 0.25, 0.36, [0, 0, 0], "lamp");
}

function universityCourt(p: Parts, lot: TownBuilding, block: Block) {
  const { width: w, depth: d, height: h } = lot;
  const front = d / 2;
  for (const side of [-1, 1]) {
    const x = side * w * 0.384;
    p.box("brick", x, h * 0.29, 0, w * 0.23, h * 0.58, d * 0.97);
    p.box("buff", x, h * 0.40, front - 0.42, w * 0.22, h * 0.78, 3.45);
    p.shape("gable", "lead", x, h * 0.58, -d * 0.04, w * 0.255, h * 0.19, d * 0.86);
    p.shape("column", "brick", x, h * 0.785, front - 0.48, 2.22, h * 0.3, 2.22);
    p.shape("cone", "lead", x, h * 0.967, front - 0.48, 2.50, h * 0.22, 2.50);
    p.window(x, h * 0.55, front + 1.36, 1.92, 2.47, "blue");
    p.window(x, h * 0.306, front + 1.38, 1.92, 2.47);
    block(x, 0, w * 0.235, d * 0.99);
    block(x, front + 0.76, w * 0.22, 1.05);
    for (const z of [-2.5, 0.8, 4.1]) {
      const paneX = x - side * w * 0.112;
      p.window(paneX, h * 0.38, z, 1.45, 2.31, "glass", -side * Math.PI / 2);
    }
  }
  p.box("brick", 0, h * 0.248, -front + 1.17, w * 0.78, h * 0.49, 2.31);
  p.box("cream", 0, h * 0.498, -front + 1.17, w * 0.83, 0.26, 2.63);
  p.glazeBays(h * 0.29, -front + 2.36, w * 0.63, 2.43, 7);
  block(0, -front + 1.17, w * 0.78, 2.31);
  p.box("lime", 0, 0.027, 0.25, w * 0.53, 0.09, d * 0.84);
  p.shape("arch", "buff", 0, 0, front - 0.43, w * 0.43, h * 0.43, 0.55);
  for (const side of [-1, 1]) {
    p.planter(side * 4.55, 0, -0.48, 1.42, 2.56);
    block(side * 4.55, -0.48, 1.42, 2.56, 0.55);
    p.bench(side * 3.4, 0, -3.7, 1.94);
  }
}

function publicCafé(p: Parts, lot: TownBuilding, block: Block) {
  const { width: w, depth: d, height: h } = lot;
  const f = d / 2;
  p.box("terracotta", 0, 1.81, -f + 0.16, w * 0.98, 3.62, 0.28);
  block(0, -f + 0.16, w * 0.98, 0.28);
  for (const side of [-1, 1]) {
    p.box("brick", side * (w / 2 - 0.20), 1.76, -0.46, 0.4, 3.52, d - 0.66);
    p.window(side * (w / 2 + 0.008), 2.02, -0.72, 2.67, 1.93, "brightGlass", side * Math.PI / 2);
    p.box("timber", side * (w / 2 - 0.22), 1.87, f - 0.13, 0.38, 3.74, 0.38);
    block(side * (w / 2 - 0.20), 0, 0.42, d);
    for (const z of [0.49, 2.79]) {
      const x = side * 4.67;
      p.shape("column", "timber", x, 0.64, z, 0.20, 1.28, 0.20, [0, 0, 0], "detail");
      p.shape("column", "cream", x, 1.22, z, 1.33, 0.12, 1.33);
      p.bench(x, 0, z - 0.71, 1.37);
      block(x, z - 0.30, 1.42, 1.68, 1.30);
    }
  }
  p.box("lime", 0, 0.041, 0.15, w, 0.09, d + 0.46);
  p.shape("gable", "evergreen", 0, h * 0.66, -0.06, w * 1.045, h * 0.34, d + 0.55);
  p.box("cream", 0, h * 0.65, 0.07, w * 1.055, 0.19, d + 0.63);
  p.shape("box", "timber", 0, 3.18, f + 0.47, w * 0.94, 0.17, 1.19, [0.15, 0, 0]);
  for (let stripe = 0; stripe < 21; stripe++) {
    p.shape("box", stripe % 2 ? "cream" : "terracotta", (stripe - 10) * w * 0.043, 3.285, f + 0.48, w * 0.043, 0.06, 1.19, [0.15, 0, 0], "detail");
  }
  p.box("evergreen", 0, 0.52, -2.2, 9.8, 1.10, 0.65);
  p.box("cream", 0, 1.145, -2.2, 9.94, 0.14, 0.78);
  block(0, -2.2, 9.8, 0.65, 1.3);
  for (const x of [-3.2, 0, 3.2]) {
    p.box("timber", x, 2.62, -f + 0.31, 1.94, 1.02, 0.28);
    p.box("slate", x, 2.61, -f + 0.18, 1.77, 0.85, 0.07);
    p.shape("column", "amber", x, 2.82, -1.93, 0.34, 0.20, 0.34, [0, 0, 0], "lamp");
  }
  p.box("lead", -2.2, 1.43, -2.19, 0.93, 0.52, 0.5, "detail");
  for (const x of [2.15, 2.42, 2.7]) p.shape("column", "cream", x, 1.305, -2.16, 0.19, 0.20, 0.19, [0, 0, 0], "detail");
}

function openPavilion(p: Parts, lot: TownBuilding, block: Block) {
  const { width: w, depth: d, height: h, kind } = lot;
  const f = d / 2;
  const water = kind === "boathouse";
  const civic = kind === "arcade";
  const roofY = h * (civic ? 0.59 : 0.69);
  p.box(water ? "timber" : "lime", 0, -0.04, 0, w, 0.15, d);
  for (const xSide of [-1, 1]) {
    for (const zSide of [-1, 1]) {
      const x = xSide * w * 0.41;
      const z = zSide * d * 0.38;
      const footing = lot.district === "waterfront" ? 1.58 : 0.3;
      p.box(civic ? "buff" : "timber", x, (roofY - footing) / 2, z, 0.26, roofY + footing, 0.29);
      block(x, z, 0.27, 0.29, roofY);
    }
  }
  if (civic) {
    p.box("brick", 0, h * 0.68, -0.19, w * 0.98, h * 0.28, d * 0.86);
    p.glazeBays(h * 0.695, d * 0.434, w * 0.86, h * 0.20, 5);
    p.shape("arch", "cream", 0, 0, f - 0.52, w * 0.80, roofY * 0.91, 0.31);
    p.box("cream", 0, h * 0.83, -0.19, w, 0.26, d * 0.89);
  } else {
    p.shape(kind === "sports" ? "barrel" : "gable", water ? "blue" : "evergreen", 0, roofY, 0, w * 1.025, h - roofY, d * 1.02);
    p.box("cream", 0, roofY - 0.08, 0, w * 1.03, 0.18, d * 1.025);
  }
  if (water) {
    p.box("blue", 0, 1.36, -f + 0.15, w * 0.88, 2.69, 0.27);
    block(0, -f + 0.15, w * 0.88, 0.27, 2.69);
    p.box("timber", 0, 0.72, -f + 0.67, w * 0.63, 0.13, 0.63, "detail");
    block(0, -f + 0.67, w * 0.63, 0.63, 0.92);
  }
  if (!water) {
    p.bench(0, 0, -f * 0.65, w * 0.53);
    block(0, -f * 0.65, w * 0.52, 0.61, 0.83);
  }
  p.shape("column", "amber", 0, roofY - 0.24, f * 0.61, 0.39, 0.24, 0.39, [0, 0, 0], "lamp");
}

function ridgeView(p: Parts, lot: TownBuilding, block: Block, slopeFoot: number) {
  const { rise, halfDeck, deckFront, deckBack, rampLimit, rampHalfWidth } = ridgeLookout;
  const canopy = rise + 2.95;
  const depth = deckFront - deckBack;
  const midpoint = (deckFront + deckBack) / 2;
  p.box("timber", 0, rise - 0.165, midpoint, halfDeck * 2.04, 0.31, depth);
  p.member("timber", [0, slopeFoot - 0.10, rampLimit], [0, rise - 0.10, deckFront], rampHalfWidth * 2.03, 0.22);
  for (const side of [-1, 1]) {
    const edge = side * halfDeck;
    const rampEdge = side * (rampHalfWidth + 0.1);
    for (const z of [deckBack + 0.2, deckFront - 0.16]) {
      p.box("timber", edge, canopy / 2 - 1.04, z, 0.36, canopy + 2.08, 0.36);
      block(edge, z, 0.37, 0.37, canopy);
    }
    p.member("timber", [edge, rise + 0.88, deckBack], [edge, rise + 0.88, deckFront], 0.095);
    p.member("brass", [rampEdge, slopeFoot + 0.81, rampLimit], [rampEdge, rise + 0.81, deckFront], 0.072);
    p.member("timber", [edge, -0.14, deckBack + 0.2], [edge, rise - 0.3, deckFront - 0.16], 0.21);
    p.member("timber", [edge, -0.14, deckFront - 0.16], [edge, rise - 0.3, deckBack + 0.2], 0.21);
    for (const portion of [0, 0.32, 0.66, 1]) {
      const z = rampLimit + portion * (deckFront - rampLimit);
      const y = slopeFoot + portion * (rise - slopeFoot);
      p.box("timber", rampEdge, y + 0.36, z, 0.10, 0.82, 0.099);
    }
    block(edge, midpoint, 0.12, depth, rise + 0.9);
    block(rampEdge, (rampLimit + deckFront) / 2, 0.12, rampLimit - deckFront, rise + 0.81);
    p.box("timber", side * (halfDeck + rampHalfWidth) / 2, rise + 0.78, deckFront, halfDeck - rampHalfWidth, 0.12, 0.12);
    block(side * (halfDeck + rampHalfWidth) / 2, deckFront, halfDeck - rampHalfWidth, 0.14, rise + 0.86);
  }
  p.box("timber", 0, rise + 0.85, deckBack, halfDeck * 2, 0.13, 0.13);
  block(0, deckBack, halfDeck * 2, 0.13, rise + 0.94);
  p.bench(-1.23, rise, deckBack + 0.65, 1.72);
  p.shape("gable", "evergreen", 0, canopy, midpoint, lot.width * 1.02, 1.41, depth * 1.08);
  p.box("cream", 0, canopy + 0.024, midpoint, lot.width * 1.045, 0.132, depth * 1.1);
  p.shape("column", "amber", 0, canopy - 0.23, deckFront - 0.23, 0.38, 0.17, 0.38, [0, 0, 0], "lamp");
}

function civicBuilding(p: Parts, lot: TownBuilding) {
  const { width: w, depth: d, height: h, kind } = lot;
  const f = d / 2;
  if (kind === "observatory") {
    p.shape("column", "brick", 0, h * 0.31, 0, w * 0.98, h * 0.62, d * 0.97);
    p.shape("column", "cream", 0, h * 0.623, 0, w * 1.04, 0.21, d * 1.006);
    p.shape("dome", "evergreen", 0, h * 0.64, 0, w * 0.95, h * 0.83, d * 0.97);
    for (let index = 0; index < 12; index++) {
      const angle = index * Math.PI / 6;
      p.window(Math.sin(angle) * w * 0.484, h * 0.40, Math.cos(angle) * d * 0.482, 1.10, 1.4, "blue", angle);
    }
    p.shape("box", "slate", 0, h * 0.849, f * 0.69, 1.37, 2.16, 0.19, [-0.69, 0, 0]);
    p.box("lime", 0, 2.72, f - 0.13, 3.1, 0.16, 0.93);
    return;
  }
  if (kind === "greenhouse") {
    p.box("buff", 0, 0.19, 0, w * 0.94, 0.37, d * 0.94);
    p.box("evergreen", 0, h * 0.36, 0, w * 0.90, h * 0.7, d * 0.90);
    p.shape("gable", "glass", 0, h * 0.70, 0, w * 0.97, h * 0.30, d * 0.98);
    p.glazeBays(h * 0.44, f * 0.914, w * 0.84, h * 0.48, 6, 0, "brightGlass");
    for (let bay = 0; bay < 5; bay++) {
      const z = (bay - 2) * d * 0.20;
      for (const side of [-1, 1]) p.member("cream", [side * w * 0.485, h * 0.70, z], [0, h, z], 0.072, 0.08, "detail");
    }
    return;
  }
  if (kind === "cabin" || kind === "lodge" || kind === "rowhouse" || kind === "restaurant") {
    const bays = kind === "rowhouse" ? 4 : 1;
    const step = w / bays;
    const colors = ["brick", "limePink", "buff", "ochre"] as const;
    for (let index = 0; index < bays; index++) {
      const x = (index + 0.5) * step - w / 2;
      const eave = h * (index % 2 ? 0.63 : 0.70);
      p.box(bays > 1 ? colors[index] : kind === "restaurant" ? "limePink" : "timber", x, eave / 2, 0, step * 0.965, eave, d * 0.92);
      p.shape("gable", kind === "restaurant" ? "terracotta" : "lead", x, eave, 0, step, h - eave, d * 0.97);
      p.window(x, eave * 0.68, f * 0.935, step * 0.43, eave * 0.43, "brightGlass");
      p.window(x + step * 0.22, eave * 0.29, f * 0.944, step * 0.26, eave * 0.36);
      p.box("cream", x, eave * 0.42, f * 0.945, step * 0.765, 0.10, 0.65);
      p.box("brick", x - step * 0.31, eave * 1.30, -d * 0.16, step * 0.13, eave * 0.42, d * 0.13);
      p.planter(x, 0, f - 0.22, step * 0.36, 0.65);
    }
    return;
  }
  if (kind === "museum") {
    p.box("lime", -w * 0.10, h * 0.33, 0, w * 0.75, h * 0.66, d * 0.93);
    p.shape("column", "cedar", w * 0.23, h * 0.45, -d * 0.12, w * 0.51, h * 0.92, d * 0.73);
    p.shape("column", "cream", w * 0.23, h * 0.924, -d * 0.12, w * 0.54, 0.26, d * 0.765);
    p.shape("dome", "blue", w * 0.23, h * 0.936, -d * 0.12, w * 0.44, h * 0.22, d * 0.63);
    p.glazeBays(h * 0.42, f * 0.945, w * 0.65, h * 0.24, 5, -w * 0.14);
    p.shape("arch", "ochre", -w * 0.28, 0.03, f * 0.963, w * 0.26, h * 0.59, 0.46);
    return;
  }
  if (kind === "terraces") {
    for (let floor = 0; floor < 4; floor++) {
      const width = w * (0.96 - floor * 0.115);
      const depth = d * (0.91 - floor * 0.12);
      const centerX = -floor * 0.29;
      const centerZ = -floor * 0.38;
      const y = h * (floor + 0.5) / 4;
      p.box(floor % 2 ? "blue" : "evergreen", centerX, y, centerZ, width, h * 0.232, depth);
      p.glazeBays(y, centerZ + depth / 2 + 0.06, width * 0.90, h * 0.154, 5, centerX, "brightGlass");
      p.box("cream", centerX, y + h * 0.123, centerZ, width + 0.4, 0.22, depth + 0.59);
      if (floor < 3) p.planter(centerX + width * 0.32, y + h * 0.13, centerZ + depth / 2 - 0.04, width * 0.23, 0.55);
    }
    return;
  }
  if (kind === "forum") {
    p.shape("column", "buff", 0, h * 0.39, 0, w * 0.965, h * 0.78, d * 0.96);
    p.shape("column", "slate", 0, h * 0.81, 0, w * 0.965, h * 0.13, d * 0.96);
    p.shape("column", "cream", 0, h * 0.89, 0, w, h * 0.055, d);
    for (let index = 0; index < 10; index++) {
      const turn = index * Math.PI / 5;
      p.window(Math.sin(turn) * w * 0.45, h * 0.52, Math.cos(turn) * d * 0.45, w * 0.225, h * 0.31, "brightGlass", turn);
    }
    return;
  }

  const auditorium = kind === "auditorium";
  p.box(auditorium ? "terracotta" : "lime", 0, h * 0.327, -0.11, w * 0.92, h * 0.65, d * 0.91);
  p.shape(auditorium ? "barrel" : "gable", auditorium ? "lead" : "blue", 0, h * 0.652, -0.13, w * 0.97, h * 0.30, d * 0.92);
  p.box("buff", 0, h * 0.40, f * 0.78, w * 0.78, h * 0.24, d * 0.15);
  p.glazeBays(h * 0.45, f * 0.949, w * 0.78, h * 0.15, auditorium ? 6 : 4, 0, "blue");
  for (const side of [-1, 1]) {
    p.box("cream", side * w * 0.37, h * 0.32, f * 0.95, 0.26, h * 0.58, 0.35);
    p.planter(side * w * 0.32, 0, f * 0.87, 1.74, 0.75);
  }
}

function isTechnical(kind: TownBuilding["kind"]) {
  return kind === "laboratory" || kind === "studio" || kind === "works" || kind === "headquarters" || kind === "utility";
}

function place(p: Parts, lot: TownBuilding, block: Block, foundation: number, slopeFoot: number) {
  const { width, depth, kind } = lot;
  if (!lot.public) {
    p.box("buff", 0, (0.1 - foundation) / 2, 0, width, foundation + 0.1, depth);
    block(0, 0, width, depth);
  }
  if (kind === "library") raisedLibrary(p, lot, block);
  else if (kind === "university") universityCourt(p, lot, block);
  else if (kind === "cafe") publicCafé(p, lot, block);
  else if (kind === "lookout") ridgeView(p, lot, block, slopeFoot);
  else if (lot.public) openPavilion(p, lot, block);
  else if (isTechnical(kind)) technicalBuilding(p, lot);
  else civicBuilding(p, lot);
}

function facadeSign(lot: TownBuilding, elevation: number) {
  const texture = createCampusSign(720, 142, (ctx) => {
    drawCampusMonogram(ctx, 37, 35, 60);
    ctx.fillStyle = campusSign.parchment;
    ctx.font = "bold 37px Georgia, serif";
    ctx.fillText(lot.name, 120, 68, 565);
    ctx.fillStyle = campusSign.brass;
    ctx.font = "bold 17px Arial, sans-serif";
    ctx.fillText(lot.public ? "PUBLIC ACCESS" : "TOWN LANDMARK", 121, 106);
  });
  const sign = new Mesh(new PlaneGeometry(Math.min(6.8, lot.width * 0.81), 1.09), new MeshBasicMaterial({ map: texture, toneMapped: false }));
  const turn = townBuildingAngle(lot.front);
  const distance = lot.depth / 2 + (lot.kind === "university" ? 0.66 : 0.17);
  const height = lot.kind === "library" ? 5.52 : lot.kind === "university" ? 4.55 : lot.kind === "lookout" ? ridgeLookout.rise + 2.63 : Math.min(3.90, lot.height * 0.59);
  sign.position.set(lot.x + Math.sin(turn) * distance, elevation + height, lot.z + Math.cos(turn) * distance);
  sign.rotation.y = turn;
  return sign;
}

export function createTownArchitecture(groundHeight: (x: number, z: number) => number) {
  const group = new Group();
  group.name = "District architecture";
  const colliders: Collider[] = [];
  const cameraColliders: Collider[] = [];
  const meshes = createBuildingMeshes();
  const byDistrict = new Map<TownBuildingDistrict, { batches: BuildingBatches; lots: TownBuilding[] }>();
  for (const lot of townBuildings) {
    let district = byDistrict.get(lot.district);
    if (!district) {
      district = { batches: new Map(), lots: [] };
      byDistrict.set(lot.district, district);
    }
    district.lots.push(lot);
    const y = groundHeight(lot.x, lot.z);
    const p = new BuildingParts(district.batches, lot, y);
    const angle = townBuildingAngle("front" in lot ? lot.front : undefined);
    const crosswise = Math.abs(Math.sin(angle)) > 0.5;
    const { minX, maxX, minZ, maxZ } = townBuildingFootprint(lot);
    const foundation = Math.max(0.54, y - Math.min(groundHeight(minX, minZ), groundHeight(minX, maxZ), groundHeight(maxX, minZ), groundHeight(maxX, maxZ)) + 0.22);
    const slopeFoot = lot.kind === "lookout" ? groundHeight(lot.x - ridgeLookout.rampLimit, lot.z) - y : 0;
    function solid(x: number, z: number, w: number, d: number, top: number) {
      const point = p.world(x, z);
      const halfWidth = (crosswise ? d : w) / 2;
      const halfDepth = (crosswise ? w : d) / 2;
      return { minX: point.x - halfWidth, maxX: point.x + halfWidth, minZ: point.z - halfDepth, maxZ: point.z + halfDepth, height: y + top };
    }
    place(p, lot, (x, z, w, d, top = lot.height + 0.1) => colliders.push(solid(x, z, w, d, top)), foundation, slopeFoot);
    if ("public" in lot && lot.kind !== "university") {
      const ceiling = lot.kind === "library" ? lot.height * 0.79
        : lot.kind === "cafe" ? lot.height * 0.64
        : lot.kind === "arcade" ? lot.height * 0.54
        : lot.kind === "lookout" ? ridgeLookout.rise + 2.9
        : lot.height * 0.67;
      cameraColliders.push({ ...solid(0, 0, lot.width, lot.depth, lot.height), bottom: y + ceiling });
    }
  }
  const sectors = [...byDistrict].map(([id, { batches, lots }]) => {
    const { group: sector, near } = meshes.compile(batches);
    sector.name = `${id} buildings`;
    near.visible = false;
    group.add(sector);
    return { lots, near, signageReady: false };
  });

  function update(x: number, z: number, radius: number) {
    for (const sector of sectors) {
      const visible = sector.lots.some((lot) => Math.hypot(lot.x - x, lot.z - z) < radius);
      sector.near.visible = visible;
      if (visible && !sector.signageReady) {
        for (const lot of sector.lots) sector.near.add(facadeSign(lot, groundHeight(lot.x, lot.z)));
        sector.signageReady = true;
      }
    }
  }

  return { group, colliders, cameraColliders, update, setNight: meshes.setNight };
}
