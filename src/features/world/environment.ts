import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { seededRandom } from "@/components/three/random";

const HORIZONTAL = -Math.PI / 2;

type Paint = {
  color: string;
  roughness?: number;
  metalness?: number;
};

type Batch = {
  geometry: THREE.BufferGeometry;
  instances: { matrix: THREE.Matrix4; color: THREE.Color }[];
  castShadow: boolean;
};

export type SceneryCollider = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height?: number;
};

type Walkway = { x: number; z: number; width: number; depth: number; y: number };

function roundedRectangle(width: number, depth: number, radius: number) {
  const x = width / 2;
  const y = depth / 2;
  const corner = Math.min(x, y, radius);
  const shape = new THREE.Shape();
  shape.moveTo(-x + corner, -y);
  shape.lineTo(x - corner, -y);
  shape.quadraticCurveTo(x, -y, x, -y + corner);
  shape.lineTo(x, y - corner);
  shape.quadraticCurveTo(x, y, x - corner, y);
  shape.lineTo(-x + corner, y);
  shape.quadraticCurveTo(-x, y, -x, y - corner);
  shape.lineTo(-x, -y + corner);
  shape.quadraticCurveTo(-x, -y, -x + corner, -y);
  return shape;
}

function shoreline() {
  const shape = new THREE.Shape();
  shape.moveTo(-2.58, -0.16);
  shape.bezierCurveTo(-2.31, -0.93, -1.07, -1.07, -0.25, -0.88);
  shape.bezierCurveTo(0.95, -0.69, 1.47, -0.88, 2.42, -0.54);
  shape.bezierCurveTo(3.15, -0.26, 2.82, 0.45, 1.88, 0.68);
  shape.bezierCurveTo(0.86, 0.93, 0.64, 0.4, -0.43, 0.76);
  shape.bezierCurveTo(-1.53, 1.13, -2.93, 0.69, -2.58, -0.16);
  return shape;
}

export function createCampusEnvironment({ walkable = false }: { walkable?: boolean } = {}) {
  const group = new THREE.Group();
  group.name = "Campus terrain and gardens";

  const random = seededRandom(709);
  const palette = new Map<string, THREE.MeshStandardMaterial>();
  const colors = new Map<string, THREE.Color>();
  const batches = new Map<string, Batch>();
  const transform = new THREE.Object3D();
  const colliders: SceneryCollider[] = [];
  const walkways: Walkway[] = [];
  const geometries = {
    block: new THREE.BoxGeometry(1, 1, 1),
    stone: new THREE.IcosahedronGeometry(0.5, 0),
    canopy: new THREE.IcosahedronGeometry(0.5, 1),
    rod: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    taper: new THREE.CylinderGeometry(0.07, 0.5, 1, 7),
    cone: new THREE.ConeGeometry(0.5, 1, 8),
  };

  const stone = "#d6d2c9";
  const paving = "#e4e1d9";
  const mortar = "#aaa59b";
  const wood = "#a6764f";
  const metal = "#2f383f";
  const cream = "#f5f3ed";
  const foliage = ["#4f7d45", "#6b9550", "#3f6a3f", "#86a85a", "#2f5a48", "#5f8a58"];
  const flowers = ["#e07a5f", "#f2b84b", "#f4d6a0", "#f7f1e3", "#b56576"];

  function obstacle(x: number, z: number, width: number, depth: number, height: number) {
    if (!walkable) return;
    colliders.push({
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2,
      height,
    });
  }

  function material(paint: Paint | string) {
    const settings = typeof paint === "string" ? { color: paint } : paint;
    const key = JSON.stringify(settings);
    const existing = palette.get(key);
    if (existing) return existing;
    const next = new THREE.MeshStandardMaterial({ roughness: 0.87, ...settings });
    palette.set(key, next);
    return next;
  }

  function mesh(geometry: THREE.BufferGeometry, paint: Paint | string, shadow = false) {
    const element = new THREE.Mesh(geometry, material(paint));
    element.receiveShadow = true;
    element.castShadow = shadow;
    group.add(element);
    return element;
  }

  function tile(
    kind: keyof typeof geometries,
    color: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    rotation = 0,
    castShadow = true,
  ) {
    const key = `${kind}/${castShadow}`;
    let batch = batches.get(key);
    if (!batch) {
      batch = { geometry: geometries[kind], instances: [], castShadow };
      batches.set(key, batch);
    }
    let tint = colors.get(color);
    if (!tint) {
      tint = new THREE.Color(color);
      colors.set(color, tint);
    }
    transform.position.set(x, y, z);
    transform.scale.set(width, height, depth);
    transform.rotation.set(0, rotation, 0);
    transform.updateMatrix();
    batch.instances.push({ matrix: transform.matrix.clone(), color: tint });
  }

  function surface(shape: THREE.Shape, color: Paint | string, x: number, y: number, z: number) {
    const element = mesh(new THREE.ShapeGeometry(shape, 14), color);
    element.rotation.x = HORIZONTAL;
    element.position.set(x, y, z);
    return element;
  }

  function slab(
    width: number,
    depth: number,
    radius: number,
    top: number,
    height: number,
    color: string,
  ) {
    const geometry = new THREE.ExtrudeGeometry(roundedRectangle(width, depth, radius), {
      depth: height,
      bevelEnabled: true,
      bevelSize: 0.11,
      bevelThickness: 0.08,
      bevelSegments: 2,
      curveSegments: 10,
      steps: 1,
    });
    const element = mesh(geometry, color, true);
    element.rotation.x = HORIZONTAL;
    element.position.y = top - height - 0.08;
  }

  if (!walkable) {
    slab(18.12, 12.59, 1.02, -0.76, 0.23, "#85715b");
    slab(18.7, 13.18, 1.21, -0.3, 0.46, "#bf9875");
    slab(18.84, 13.32, 1.27, -0.19, 0.11, "#dfbd90");
    slab(18.93, 13.38, 1.3, -0.01, 0.19, "#b4a778");

    // A slim masonry subdivision catches the light along the two exposed faces.
    for (let i = 0; i < 26; i++) {
      const x = -8.09 + i * 0.65;
      tile(
        "block",
        i % 5 === 0 ? "#b08567" : "#c6a17d",
        x,
        -0.55,
        6.61,
        0.62,
        0.23,
        0.045,
        0,
        false,
      );
    }
    for (let i = 0; i < 17; i++) {
      const z = -5.35 + i * 0.66;
      tile(
        "block",
        i % 5 === 2 ? "#b08567" : "#c6a17d",
        9.38,
        -0.55,
        z,
        0.045,
        0.23,
        0.63,
        0,
        false,
      );
    }
  }
  surface(roundedRectangle(18.88, 13.32, 1.31), walkable ? "#bbb488" : "#cbc095", 0, 0, 0);

  const gardens: [number, number, number, number, string][] = [
    [-5.7, -3.53, 4.47, 3.2, "#a6aa74"],
    [-0.87, -3.73, 4.57, 2.96, "#afb07a"],
    [5.07, -3.66, 5.31, 2.96, "#a6aa77"],
    [-5.74, 0.67, 4.42, 3.02, "#a7aa73"],
    [5.96, 0.7, 4.86, 2.96, "#b0ae72"],
    [-0.3, 2.85, 4.84, 2.88, "#a8ac76"],
    [4.42, 4.37, 4.13, 2.76, "#a9ab76"],
    [-5.25, 4.77, 4.4, 2.03, "#a2a671"],
    [0, -5.85, 13.05, 0.88, "#a2a775"],
    [8.31, 0.2, 1.2, 9.25, "#a1a771"],
    [-8.34, 0.0, 1.13, 9.64, "#a6aa76"],
    [-0.25, 6.06, 13.9, 0.74, "#a5aa74"],
  ];
  for (const [x, z, width, depth, color] of gardens) {
    surface(roundedRectangle(width, depth, Math.min(depth / 2, 0.34)), color, x, 0.008, z);
  }

  function walkway(x: number, z: number, width: number, depth: number, y = 0.023, rotation = 0) {
    if (walkable && rotation === 0) walkways.push({ x, z, width, depth, y });
    const radius = Math.min(width / 2, depth / 2, 0.29);
    const lower = surface(
      roundedRectangle(width + 0.08, depth + 0.08, radius),
      mortar,
      x,
      y - 0.006,
      z,
    );
    const upper = surface(roundedRectangle(width, depth, radius), paving, x, y, z);
    lower.rotation.z = rotation;
    upper.rotation.z = rotation;
  }

  walkway(0, -1.64, 16.06, 0.86);
  walkway(-3.18, 1.53, 0.78, 6.17, 0.026);
  walkway(2.56, 0.81, 0.88, 5.48, 0.027);
  walkway(-1.92, 4.49, 9.15, 0.85, 0.031);
  walkway(4.59, 2.54, 4.7, 0.73, 0.031);
  walkway(7.72, 0.44, 0.64, 8.95, 0.024);
  walkway(-7.75, 0.23, 0.69, 8.83, 0.024);
  walkway(0.9, 5.35, 0.86, 2.39, 0.033);
  walkway(0.86, -0.79, 0.63, 1.57, 0.03);
  walkway(0.86, 1.08, 0.63, 1.0, 0.03);

  const doors: [number, number, number, number][] = [
    [-5.65, -2.07, 0.72, 0.87],
    [-0.5, -2.09, 0.7, 0.91],
    [5.25, -2.12, 0.76, 0.96],
    [-5.8, 2.07, 0.78, 1.47],
    [5.85, 2.05, 0.82, 1.35],
    [0.0, 4.07, 0.86, 0.96],
    [3.35, 5.08, 0.73, 0.87],
  ];
  for (const [x, z, width, depth] of doors) {
    walkway(x, z, width, depth, 0.035);
    for (let i = -1; i <= 1; i++) {
      tile("block", "#cfbfa3", x, 0.038, z + i * 0.16, width * 0.83, 0.006, 0.018, 0, false);
    }
  }

  for (let i = 0; i < 62; i++) {
    const x = -7.6 + i * 0.25;
    tile("block", "#d5c5a9", x, 0.027, -1.64, 0.012, 0.007, 0.66, 0, false);
  }
  for (const [from, steps, fixed, alongZ] of [
    [-6.17, 32, 4.49, false],
    [-1.32, 25, -3.18, true],
    [-1.52, 21, 2.56, true],
    [2.94, 16, 2.54, false],
  ] as const) {
    for (let i = 0; i < steps; i++) {
      const next = from + i * 0.24;
      tile(
        "block",
        "#d5c5a9",
        alongZ ? fixed : next,
        0.034,
        alongZ ? next : fixed,
        alongZ ? 0.64 : 0.012,
        0.006,
        alongZ ? 0.012 : 0.64,
        0,
        false,
      );
    }
  }

  // Sandstone edging, a shadowed basin rim, and shallow blue-green water.
  const pondX = -0.32;
  const pondZ = -0.09;
  surface(shoreline(), "#c2ad87", pondX, 0.026, pondZ).scale.set(1.09, 1.18, 1);
  surface(shoreline(), "#526e60", pondX, 0.033, pondZ).scale.set(1.025, 1.055, 1);
  surface(shoreline(), { color: "#6d9f96", roughness: 0.3, metalness: 0.12 }, pondX, 0.039, pondZ);
  surface(
    shoreline(),
    { color: "#7ba69c", roughness: 0.42 },
    pondX - 0.25,
    0.041,
    pondZ + 0.04,
  ).scale.set(0.62, 0.57, 1);

  for (let i = 0; i < 30; i++) {
    const x = pondX + (random() - 0.5) * 4.47;
    const z = pondZ + (random() - 0.5) * 0.72;
    const width = 0.065 + random() * 0.23;
    tile(
      "block",
      i % 4 === 0 ? "#93bdab" : "#82aa9f",
      x,
      0.047,
      z,
      width,
      0.004,
      0.011,
      random() * 0.17,
      false,
    );
  }

  for (let i = 0; i < 12; i++) {
    const z = -0.88 + i * 0.138;
    const elevation = Math.sin((i / 11) * Math.PI) * 0.12 + 0.095;
    tile("block", i % 3 ? "#ae7953" : "#bd8b61", 0.78, elevation, z, 0.64, 0.074, 0.13);
    for (const x of [0.485, 1.075]) {
      tile("block", wood, x, elevation + 0.238, z, 0.036, 0.032, 0.14);
      if (i % 3 === 0 || i === 11) {
        tile("block", wood, x, elevation + 0.1, z, 0.047, 0.26, 0.047);
      }
    }
  }
  if (walkable) {
    // The center lane stays open at the bridge while the approximate banks block wading.
    obstacle(-1.33, -0.02, 3.61, 1.41, 0.08);
    obstacle(1.67, -0.16, 1.23, 1.16, 0.08);
    obstacle(-2.02, -0.72, 1.68, 0.37, 0.08);
    obstacle(-1.46, 0.7, 2.4, 0.29, 0.08);
    obstacle(0.465, -0.08, 0.08, 1.53, 0.36);
    obstacle(1.095, -0.08, 0.08, 1.53, 0.36);

    for (const [z, direction] of [
      [-0.945, -1],
      [0.704, 1],
    ] as const) {
      const ramp = mesh(new THREE.BoxGeometry(0.64, 0.033, 0.31), wood, true);
      ramp.position.set(0.78, 0.067, z + direction * 0.144);
      ramp.rotation.x = direction * 0.37;
    }
  }

  const fountainX = -0.85;
  if (!walkable) {
    tile("rod", "#d8c5aa", fountainX, 0.09, pondZ, 0.58, 0.1, 0.58);
    tile("rod", "#af9b7d", fountainX, 0.153, pondZ, 0.27, 0.064, 0.27);
    tile("rod", "#a6cbc0", fountainX, 0.22, pondZ, 0.038, 0.1, 0.038);
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const point = (scale: number, y: number) =>
        new THREE.Vector3(fountainX + scale * Math.cos(angle), y, pondZ + scale * Math.sin(angle));
      const stream = new THREE.QuadraticBezierCurve3(
        point(0.02, 0.24),
        point(0.15, 0.47),
        point(0.42, 0.05),
      );
      mesh(new THREE.TubeGeometry(stream, 8, 0.011, 4, false), "#b9d9cc");
    }
  }
  const ripples = [0, 1, 2].map(() => {
    const element = mesh(new THREE.RingGeometry(0.77, 0.797, 32), "#a0c4b5");
    element.rotation.x = HORIZONTAL;
    element.position.set(walkable ? -0.32 : fountainX, 0.052, pondZ);
    return element;
  });

  function hedge(x: number, z: number, size: number, colorIndex: number) {
    tile(
      "canopy",
      foliage[colorIndex],
      x,
      size * 0.33,
      z,
      size,
      size * 0.69,
      size * 0.73,
      random() * Math.PI,
    );
  }

  function tree(
    x: number,
    z: number,
    height: number,
    style: "round" | "cypress" | "pine",
    colorIndex: number,
  ) {
    const trunk = Math.max(0.045, height * 0.075);
    const footprint = style === "round" ? trunk : Math.max(trunk, height * 0.22);
    obstacle(x, z, footprint, footprint, height);
    tile("rod", "#776049", x, height * 0.24, z, trunk, height * 0.48, trunk);
    const primary = foliage[colorIndex];
    const secondary = foliage[(colorIndex + 1) % foliage.length];

    if (style === "cypress") {
      tile(
        "taper",
        primary,
        x,
        height * 0.56,
        z,
        height * 0.35,
        height * 0.84,
        height * 0.37,
        random() * Math.PI,
      );
      tile(
        "cone",
        secondary,
        x + height * 0.03,
        height * 0.69,
        z,
        height * 0.23,
        height * 0.64,
        height * 0.23,
        0.44,
      );
      return;
    }

    if (style === "pine") {
      for (let i = 0; i < 3; i++) {
        const width = height * (0.67 - i * 0.14);
        tile(
          "cone",
          i % 2 ? secondary : primary,
          x,
          height * (0.46 + i * 0.19),
          z,
          width,
          height * 0.43,
          width,
          i * 0.3,
        );
      }
      return;
    }

    tile(
      "canopy",
      secondary,
      x,
      height * 0.64,
      z,
      height * 0.72,
      height * 0.66,
      height * 0.7,
      0.44,
    );
    tile(
      "canopy",
      primary,
      x - height * 0.18,
      height * 0.74,
      z,
      height * 0.54,
      height * 0.57,
      height * 0.55,
      1.78,
    );
    tile(
      "canopy",
      primary,
      x + height * 0.19,
      height * 0.62,
      z - height * 0.13,
      height * 0.45,
      height * 0.46,
      height * 0.46,
      3.32,
    );
  }

  const perimeter = [
    [-8.27, -5.11],
    [-8.22, -3.72],
    [-8.47, -2.51],
    [-8.26, -1.12],
    [-8.37, 0.44],
    [-8.4, 2.05],
    [-8.14, 3.43],
    [-7.74, 5.05],
    [-6.64, 5.91],
    [-5.15, 6.0],
    [-3.88, 6.03],
    [-2.55, 6.04],
    [-1.28, 6.12],
    [2.25, 6.05],
    [5.4, 5.93],
    [6.77, 5.86],
    [8.43, 4.91],
    [8.54, 3.7],
    [8.48, 2.28],
    [8.53, 0.85],
    [8.48, -0.6],
    [8.61, -2.02],
    [8.43, -3.26],
    [8.4, -4.69],
    [7.25, -5.77],
    [5.85, -5.91],
    [4.48, -5.92],
    [2.98, -5.91],
    [1.35, -5.92],
    [-0.14, -5.81],
    [-1.62, -5.93],
    [-3.14, -5.86],
    [-4.68, -5.94],
    [-6.22, -5.8],
    [-7.36, -5.78],
  ];
  for (const [i, [x, z]] of perimeter.entries()) {
    const foreground = z > 4.8 || x > 7.9;
    const height = (foreground ? 0.52 : 0.86) + random() * (foreground ? 0.61 : 0.72);
    const type = i % 5 === 0 ? "pine" : i % 3 === 0 ? "cypress" : "round";
    tree(x, z, height, type, i % foliage.length);
    hedge(x + 0.26, z + 0.15, 0.27 + random() * 0.2, (i + 1) % foliage.length);
  }

  const interior = [
    [-3.47, -4.67],
    [-2.86, -2.91],
    [1.45, -4.65],
    [2.33, -2.46],
    [3.08, -4.81],
    [7.33, -4.34],
    [3.41, 0.34],
    [4.25, -0.56],
    [7.24, 1.59],
    [-3.88, -0.58],
    [-3.94, 1.4],
    [-6.86, 2.54],
    [-1.79, 1.69],
    [-2.25, 3.08],
    [1.63, 2.99],
    [1.83, 3.79],
    [5.17, 4.63],
    [6.19, 3.85],
    [-6.51, 4.85],
    [-4.23, 4.92],
  ];
  for (const [i, [x, z]] of interior.entries()) {
    const height = 0.62 + random() * 0.44;
    tree(x, z, height, i % 5 === 0 ? "cypress" : "round", (i + 2) % foliage.length);
    hedge(x + 0.2, z - 0.26, 0.26 + random() * 0.13, i % foliage.length);
  }

  const beds: [number, number, number, number][] = [
    [-6.53, 5.15, 2.24, 0.53],
    [-4.48, 5.54, 1.14, 0.56],
    [-2.34, 2.03, 0.49, 1.13],
    [-5.04, 2.35, 0.55, 0.37],
    [-6.62, 2.35, 0.55, 0.37],
    [5.15, 1.91, 0.51, 0.35],
    [6.55, 1.91, 0.51, 0.35],
    [5.63, 3.56, 1.72, 0.6],
    [3.26, -2.65, 0.52, 0.96],
    [-3.43, -3.64, 0.63, 1.1],
    [-1.41, -2.17, 0.73, 0.35],
    [0.43, -2.17, 0.73, 0.35],
    [-2.44, 0.53, 0.7, 0.27],
    [1.93, 0.46, 0.7, 0.31],
  ];
  for (const [i, [x, z, width, depth]] of beds.entries()) {
    const radius = Math.min(width / 2, depth / 2, 0.17);
    surface(roundedRectangle(width, depth, radius), "#b69d72", x, 0.022, z);
    surface(roundedRectangle(width - 0.08, depth - 0.08, radius), "#807d56", x, 0.024, z);
    const count = Math.floor(5 + width * depth * 11);
    for (let n = 0; n < count; n++) {
      const bloomX = x + (random() - 0.5) * (width - 0.12);
      const bloomZ = z + (random() - 0.5) * (depth - 0.1);
      const height = 0.055 + random() * 0.15;
      tile(
        "cone",
        foliage[(i + n) % foliage.length],
        bloomX,
        height * 0.5,
        bloomZ,
        0.095,
        height,
        0.09,
        n,
        false,
      );
      tile(
        "stone",
        flowers[(Math.floor(n / 3) + i) % flowers.length],
        bloomX,
        height,
        bloomZ,
        0.095,
        0.06,
        0.09,
        n,
        false,
      );
    }
  }

  // Seating and lamps sit beside the paths where they can be read from the overview.
  function bench(x: number, z: number, rotation: number) {
    const scale = walkable ? 0.68 : 1;
    const plank = (
      color: string,
      dx: number,
      y: number,
      dz: number,
      w: number,
      h: number,
      d: number,
    ) => {
      tile(
        "block",
        color,
        x + (dx * Math.cos(rotation) + dz * Math.sin(rotation)) * scale,
        y * scale,
        z + (-dx * Math.sin(rotation) + dz * Math.cos(rotation)) * scale,
        w * scale,
        h * scale,
        d * scale,
        rotation,
      );
    };
    obstacle(x, z, 0.68 * scale, 0.28 * scale, 0.38 * scale);

    for (const offsetX of [-0.25, 0.25]) {
      for (const offsetZ of [-0.095, 0.1]) {
        plank(
          metal,
          offsetX,
          offsetZ < 0 ? 0.165 : 0.095,
          offsetZ,
          0.044,
          offsetZ < 0 ? 0.33 : 0.19,
          0.052,
        );
      }
    }
    for (const offsetZ of [-0.093, 0, 0.093]) {
      plank(wood, 0, 0.2, offsetZ, 0.67, 0.035, 0.074);
    }
    for (const y of [0.28, 0.36]) {
      plank("#af7753", 0, y, -0.107, 0.67, 0.055, 0.038);
    }
  }

  bench(-4.58, 4.02, 0);
  bench(-5.67, 4.02, 0);
  bench(-1.82, 0.92, Math.PI);
  bench(-0.92, 0.99, Math.PI);
  bench(3.63, 3.05, Math.PI);
  bench(6.33, 3.09, Math.PI);
  bench(-2.62, -2.21, 0);

  const lamps = [
    [-7.22, -1.11],
    [-4.73, -1.09],
    [-1.82, -1.1],
    [2.11, -1.11],
    [4.23, -1.11],
    [6.83, -1.13],
    [-3.54, 3.38],
    [-6.56, 4.88],
    [-1.27, 4.94],
    walkable ? [2.03, 5.33] : [1.46, 5.49],
    [2.02, 2.11],
    [7.13, 3.06],
  ];
  for (const [x, z] of lamps) {
    obstacle(x, z, 0.13, 0.13, 0.78);
    tile("rod", stone, x, 0.048, z, 0.15, 0.096, 0.15);
    tile("rod", metal, x, 0.34, z, 0.032, 0.64, 0.032);
    tile("block", metal, x, 0.637, z, 0.115, 0.041, 0.115, Math.PI / 4);
    tile("block", cream, x, 0.698, z, 0.089, 0.098, 0.089, Math.PI / 4);
    tile("block", metal, x, 0.756, z, 0.121, 0.035, 0.121, Math.PI / 4);
  }

  for (const [x, z] of [
    [0.9, 6.37],
    [-7.15, 4.38],
    [7.08, 2.23],
  ]) {
    for (const dx of [-0.3, 0.3]) {
      obstacle(x + dx, z, 0.07, 0.07, 0.25);
      tile("rod", metal, x + dx, 0.135, z, 0.07, 0.27, 0.07);
      tile("rod", cream, x + dx, 0.225, z, 0.073, 0.045, 0.073);
    }
  }

  for (const [x, z] of [
    [-2.96, 4.9],
    [2.96, -1.91],
    [7.36, 2.34],
  ]) {
    obstacle(x, z, 0.07, 0.07, 0.71);
    tile("block", "#77624a", x, 0.34, z, 0.071, 0.68, 0.071);
    tile("block", "#526b55", x - 0.09, 0.54, z, 0.31, 0.113, 0.047);
    tile("block", "#bf8255", x + 0.08, 0.66, z, 0.32, 0.106, 0.047);
  }

  for (const [i, [x, z]] of [
    [-7.77, 3.13],
    [7.71, -3.34],
  ].entries()) {
    const color = i === 0 ? "#b66c52" : "#7e9888";
    obstacle(x, z, 0.31, 0.54, 0.33);
    tile("block", color, x, 0.15, z, 0.31, 0.15, 0.54);
    tile("block", color, x, 0.24, z - 0.08, 0.25, 0.15, 0.26);
    tile("block", "#c7d3bd", x, 0.257, z + 0.055, 0.22, 0.08, 0.012);
    tile("block", cream, x, 0.134, z + 0.272, 0.19, 0.044, 0.017);
    for (const dx of [-0.145, 0.145]) {
      for (const dz of [-0.154, 0.154]) {
        tile("rod", metal, x + dx, 0.079, z + dz, 0.147, 0.052, 0.147, 0);
      }
    }
  }

  const staticSets = new Map<
    string,
    THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[]
  >();
  for (const element of group.children) {
    if (!(element instanceof THREE.Mesh) || ripples.includes(element)) continue;
    const key = `${element.material.id}/${Boolean(element.geometry.index)}/${element.castShadow}`;
    const set = staticSets.get(key) ?? [];
    set.push(element);
    staticSets.set(key, set);
  }
  for (const set of staticSets.values()) {
    if (set.length < 2) continue;
    const geometry = mergeGeometries(
      set.map((element) => {
        element.updateMatrix();
        return element.geometry.applyMatrix4(element.matrix);
      }),
    );
    if (!geometry) {
      for (const element of set) element.geometry.applyMatrix4(element.matrix.clone().invert());
      continue;
    }
    const combined = new THREE.Mesh(geometry, set[0].material);
    combined.castShadow = set[0].castShadow;
    combined.receiveShadow = true;
    group.add(combined);
    for (const element of set) {
      group.remove(element);
      element.geometry.dispose();
    }
  }

  const instanceMaterial = material("#ffffff");
  for (const batch of batches.values()) {
    const instances = new THREE.InstancedMesh(
      batch.geometry,
      instanceMaterial,
      batch.instances.length,
    );
    batch.instances.forEach(({ matrix, color }, index) => {
      instances.setMatrixAt(index, matrix);
      instances.setColorAt(index, color);
    });
    instances.castShadow = batch.castShadow;
    instances.receiveShadow = true;
    instances.computeBoundingSphere();
    group.add(instances);
  }
  for (const geometry of Object.values(geometries)) {
    if (!Array.from(batches.values()).some((batch) => batch.geometry === geometry))
      geometry.dispose();
  }

  function animate(elapsed: number) {
    for (const [i, ripple] of ripples.entries()) {
      const phase = (elapsed * 0.63 + i / ripples.length) % 1;
      ripple.scale.set(0.34 + phase * 0.41, 0.2 + phase * 0.31, 1);
    }
  }

  animate(0.12);
  return { group, animate, colliders, walkways, lamps };
}
