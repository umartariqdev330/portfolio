import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const palette = {
  mortar: "#eceeec",
  carved: "#fafaf7",
  sandstone: "#c8c3ba",
  ochre: "#d6b487",
  brick: "#56616b",
  clay: "#3c4650",
  copper: "#d2a172",
  pine: "#1f3a36",
  sage: "#8fa395",
  leaf: "#97b083",
  roof: "#36414a",
  deck: "#a48c72",
  iron: "#29323a",
  frame: "#2b3740",
  glass: "#86b2cc",
  clear: "#c1d9e6",
  amber: "#ffd28e",
};

type Tone = keyof typeof palette;
type Point = [number, number, number];
type Profile = [number, number][];

const cube = new BoxGeometry(1, 1, 1);
const cylinder = new CylinderGeometry(1, 1, 1, 16);
const disk = new CylinderGeometry(1, 1, 1, 32);
const stoneColumn = new CylinderGeometry(0.8, 1, 1, 10);
const dome = new SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2);
const pebble = new SphereGeometry(1, 8, 5);
const orbit = new TorusGeometry(1, 0.034, 6, 40);

class Building {
  private readonly stone: BufferGeometry[] = [];
  private readonly windows: BufferGeometry[] = [];

  piece(
    model: BufferGeometry,
    tone: Tone,
    at: Point,
    size: Point = [1, 1, 1],
    angles: Point = [0, 0, 0],
    glazed = false,
  ) {
    const geometry = model.index ? model.toNonIndexed() : model.clone();
    geometry.deleteAttribute("uv");
    geometry.scale(...size);
    geometry.rotateX(angles[0]);
    geometry.rotateY(angles[1]);
    geometry.rotateZ(angles[2]);
    geometry.translate(...at);

    const color = new Color(palette[tone]);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let index = 0; index < colors.length; index += 3) {
      colors[index] = color.r;
      colors[index + 1] = color.g;
      colors[index + 2] = color.b;
    }
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    (glazed ? this.windows : this.stone).push(geometry);
  }

  box(tone: Tone, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.piece(cube, tone, [x, y, z], [w, h, d]);
  }

  drum(tone: Tone, x: number, y: number, z: number, r: number, h: number) {
    this.piece(disk, tone, [x, y, z], [r, h, r]);
  }

  profile(tone: Tone, points: Profile, x: number, y: number, front: number, depth: number) {
    const shape = new Shape(points.map(([a, b]) => new Vector2(a, b)));
    const geometry = new ExtrudeGeometry(shape, { steps: 1, depth, bevelEnabled: false });
    this.piece(geometry, tone, [x, y, front - depth]);
    geometry.dispose();
  }

  beam(tone: Tone, start: Point, end: Point, width: number, depth = width) {
    const origin = new Vector3(...start);
    const span = new Vector3(...end).sub(origin);
    const midpoint = origin.addScaledVector(span, 0.5);
    const rotation = new Euler().setFromQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), span.clone().normalize()),
      "ZYX",
    );
    this.piece(
      cube,
      tone,
      [midpoint.x, midpoint.y, midpoint.z],
      [width, span.length(), depth],
      [rotation.x, rotation.y, rotation.z],
    );
  }

  pane(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    side = false,
    tone: Tone = "glass",
  ) {
    const rotation: Point = [0, side ? Math.PI / 2 : 0, 0];
    this.piece(cube, "frame", [x, y, z], [width + 0.045, height + 0.05, 0.04], rotation);
    const glassX = x + (side ? 0.022 : 0);
    const glassZ = z + (side ? 0 : 0.022);
    this.piece(cube, tone, [glassX, y, glassZ], [width, height, 0.015], rotation, true);
    this.piece(cube, "clear", [glassX, y + height * 0.3, glassZ], [width, 0.026, 0.023], rotation);
  }

  steps(x: number, y: number, front: number, width: number, count = 3) {
    for (let index = 0; index < count; index++) {
      const step = index + 1;
      this.box("mortar", x, y + step * 0.03, front - index * 0.09, width, step * 0.06, 0.11);
      this.box("carved", x, y + step * 0.06, front - index * 0.09, width + 0.02, 0.021, 0.12);
    }
  }

  planter(x: number, y: number, z: number, width: number, depth: number) {
    this.box("sandstone", x, y + 0.075, z, width, 0.15, depth);
    this.box("deck", x, y + 0.153, z, width - 0.062, 0.018, depth - 0.056);
    for (let index = 0; index < 4; index++) {
      const offset = (index / 3 - 0.5) * (width - 0.13);
      this.piece(
        pebble,
        index % 3 ? "sage" : "leaf",
        [x + offset, y + 0.21, z],
        [0.12, 0.085 + index * 0.014, depth * 0.37],
      );
    }
  }

  compile() {
    const group = new Group();
    const batches = [
      {
        pieces: this.stone,
        material: new MeshStandardMaterial({ vertexColors: true, roughness: 0.84 }),
        window: false,
      },
      {
        pieces: this.windows,
        material: new MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.5,
          emissive: "#ffc287",
          emissiveIntensity: 0.04,
        }),
        window: true,
      },
    ];

    for (const { pieces, material, window } of batches) {
      const geometry = pieces.length ? mergeGeometries(pieces) : null;
      pieces.forEach((piece) => piece.dispose());
      if (!geometry) {
        material.dispose();
        continue;
      }
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = !window;
      mesh.receiveShadow = true;
      mesh.userData.campusWindows = window;
      group.add(mesh);
    }
    return group;
  }
}

function welcome(building: Building) {
  const centerZ = -0.12;
  building.drum("sandstone", 0, 0.048, centerZ, 1.45, 0.096);
  building.drum("mortar", 0, 0.11, centerZ, 1.36, 0.08);
  building.drum("carved", 0, 0.16, centerZ, 1.28, 0.06);
  building.drum("brick", 0, 0.192, centerZ, 1.1, 0.018);
  building.drum("mortar", 0, 0.206, centerZ, 1.04, 0.024);
  building.steps(0, 0, 1.41, 0.96);

  // The open canopy wraps the plaza without hiding its copper sculpture.
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * 1.03;
    const z = Math.sin(angle) * 1.03 + centerZ;
    if (z < 0.45) {
      building.drum("sandstone", x, 0.29, z, 0.115, 0.14);
      building.piece(stoneColumn, "carved", [x, 0.96, z], [0.067, 1.28, 0.067]);
      building.drum("mortar", x, 1.57, z, 0.105, 0.12);
    }
  }

  const roof = new Shape();
  for (let index = 0; index <= 28; index++) {
    const angle = (index / 28) * Math.PI * 1.45 - Math.PI / 5;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    if (index === 0) roof.moveTo(x * 1.19, y * 1.19);
    else roof.lineTo(x * 1.19, y * 1.19);
  }
  for (let index = 28; index >= 0; index--) {
    const angle = (index / 28) * Math.PI * 1.45 - Math.PI / 5;
    roof.lineTo(Math.cos(angle) * 0.83, Math.sin(angle) * 0.83);
  }
  roof.closePath();
  const cap = new ExtrudeGeometry(roof, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.016,
    bevelSegments: 1,
  });
  building.piece(cap, "carved", [0, 1.6, centerZ], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  building.piece(cap, "copper", [0, 1.76, centerZ], [1.012, 0.99, 0.32], [-Math.PI / 2, 0, 0]);
  building.piece(cap, "frame", [0, 1.62, centerZ], [1.017, 1.017, 0.20], [-Math.PI / 2, 0, 0]);
  cap.dispose();

  for (const side of [-1, 1]) {
    const x = side * 0.77;
    building.drum("sandstone", x, 0.145, -0.79, 0.24, 0.12);
    building.drum("carved", x, 0.213, -0.79, 0.226, 0.045);
    building.piece(pebble, "sage", [x, 0.272, -0.79], [0.18, 0.091, 0.17]);
    building.piece(cylinder, "amber", [side * 0.66, 1.548, -0.58], [0.063, 0.059, 0.063]);
  }

  building.drum("sandstone", 0, 0.29, 0.03, 0.32, 0.145);
  building.drum("clay", 0, 0.39, 0.03, 0.25, 0.11);
  building.piece(orbit, "copper", [0, 0.96, 0.03], [0.53, 0.62, 0.72], [0.06, 0.28, -0.28]);
  building.piece(orbit, "brick", [0, 0.96, 0.03], [0.54, 0.58, 0.72], [0.81, -0.5, 0.53]);
  building.piece(pebble, "clear", [0.015, 0.99, 0.03], [0.16, 0.16, 0.16]);
  building.planter(-0.86, 0.18, 0.61, 0.57, 0.25);
  building.planter(0.86, 0.18, 0.61, 0.57, 0.25);
}

function innovation(building: Building) {
  building.box("sandstone", 0, 0.095, 0, 3.33, 0.18, 2.14);
  building.box("mortar", 0, 0.2, 0, 3.22, 0.07, 2.06);
  building.box("frame", -0.65, 0.83, -0.03, 1.92, 1.26, 1.75);
  building.box("iron", 0.91, 0.79, -0.06, 1.36, 1.15, 1.73);
  const shell: Profile = [
    [-1.01, 1.28],
    [1.01, 1.28],
    [0.86, 1.85],
    [0.32, 2.34],
    [-0.88, 2.34],
  ];
  building.profile("mortar", shell, -0.58, 0, 0.88, 1.82);
  building.profile(
    "carved",
    [
      [-1.06, 2.32],
      [0.32, 2.32],
      [0.91, 1.8],
      [1.06, 1.86],
      [0.36, 2.46],
      [-1.06, 2.46],
    ],
    -0.58,
    0,
    0.96,
    1.94,
  );
  building.profile(
    "sage",
    [
      [-0.75, 1.27],
      [0.75, 1.27],
      [0.54, 1.77],
      [-0.75, 1.87],
    ],
    0.89,
    0,
    0.96,
    1.92,
  );
  building.profile(
    "mortar",
    [
      [-0.77, 1.86],
      [0.54, 1.76],
      [0.81, 1.25],
      [0.93, 1.3],
      [0.65, 1.87],
      [-0.77, 1.98],
    ],
    0.89,
    0,
    1.02,
    2.04,
  );

  for (const y of [0.66, 1.2]) {
    for (let index = 0; index < 9; index++) {
      const x = -1.44 + index * 0.343;
      if (Math.abs(x + 0.25) > 0.23 || y > 1)
        building.pane(x, y, 0.88, 0.29, 0.4, false, index % 3 ? "glass" : "clear");
    }
    for (let index = 0; index < 5; index++) {
      building.pane(
        1.586,
        y,
        -0.71 + index * 0.33,
        0.265,
        0.41,
        true,
        index % 2 ? "glass" : "clear",
      );
    }
  }
  for (let index = 0; index < 5; index++) {
    building.pane(
      -1.37 + index * 0.27,
      1.67,
      0.906,
      0.216,
      0.39,
      false,
      index % 2 ? "glass" : "clear",
    );
  }

  building.pane(-0.25, 0.59, 0.91, 0.43, 0.7);
  building.box("mortar", -0.25, 0.95, 1.012, 0.98, 0.065, 0.42);
  building.box("ochre", -0.25, 0.927, 1.17, 0.99, 0.04, 0.07);
  building.box("mortar", -0.702, 0.57, 1.17, 0.045, 0.72, 0.055);
  building.box("mortar", 0.202, 0.57, 1.17, 0.045, 0.72, 0.055);
  building.steps(-0.25, 0, 1.31, 0.95);
  building.planter(0.94, 0.105, 1.108, 0.91, 0.26);

  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < 4; column++) {
      const x = -1.32 + column * 0.25;
      const z = -0.6 + row * 0.37;
      building.box("carved", x, 2.48, z, 0.226, 0.04, 0.28);
      building.piece(cube, "frame", [x, 2.53, z], [0.225, 0.038, 0.29], [0.21, 0, 0]);
      for (const delta of [-0.07, 0.07]) {
        building.piece(cube, "glass", [x + delta, 2.55, z], [0.013, 0.012, 0.273], [0.21, 0, 0]);
      }
    }
  }

  // A slatted roof terrace crowns the lower wing without extending the site boundary.
  building.box("sandstone", 0.92, 1.905, -0.59, 0.92, 0.086, 0.61);
  for (const x of [0.51, 1.32]) {
    for (const z of [-0.85, -0.35]) building.box("frame", x, 2.083, z, 0.043, 0.35, 0.044);
  }
  for (let index = 0; index < 5; index++) {
    building.box("carved", 0.92, 2.259, -0.87 + index * 0.135, 0.92, 0.043, 0.067);
  }
  building.planter(1.205, 1.943, -0.58, 0.24, 0.27);
}

function observatory(building: Building) {
  const x = -0.46;
  const z = -0.015;
  building.box("sandstone", 0, 0.075, -0.03, 3.0, 0.15, 2.0);
  building.box("mortar", 0.75, 0.64, -0.09, 1.27, 1.11, 1.6);
  building.box("brick", 0.82, 1.19, -0.09, 1.21, 0.15, 1.69);
  building.box("carved", 0.77, 1.27, -0.1, 1.45, 0.07, 1.8);
  building.box("sandstone", 0.91, 1.43, -0.52, 0.54, 0.27, 0.36);
  building.box("roof", 0.91, 1.58, -0.52, 0.62, 0.06, 0.45);
  for (let index = 0; index < 3; index++) {
    building.pane(0.36 + index * 0.4, 0.82, 0.718, 0.29, 0.39);
    building.pane(1.396, 0.77, -0.55 + index * 0.43, 0.33, 0.41, true);
  }
  building.planter(1.02, 0.15, 0.86, 0.68, 0.21);

  building.drum("mortar", x, 0.18, z, 0.99, 0.19);
  building.drum("brick", x, 0.77, z, 0.92, 1.32);
  building.drum("sandstone", x, 1.42, z, 0.985, 0.105);
  building.drum("carved", x, 1.5, z, 1, 0.075);
  building.drum("frame", x, 1.59, z, 0.94, 0.116);
  building.piece(dome, "glass", [x, 1.63, z], [0.92, 1.045, 0.92]);
  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2;
    const px = x + Math.sin(angle) * 0.92;
    const pz = z + Math.cos(angle) * 0.92;
    building.piece(cube, "sandstone", [px, 0.806, pz], [0.087, 1.19, 0.07], [0, angle, 0]);
    if (index % 2 === 1) {
      const windowAngle = angle + Math.PI / 12;
      const wx = x + Math.sin(windowAngle) * 0.92;
      const wz = z + Math.cos(windowAngle) * 0.92;
      building.piece(cube, "frame", [wx, 1.02, wz], [0.29, 0.52, 0.075], [0, windowAngle, 0]);
      building.piece(
        cube,
        "clear",
        [wx + Math.sin(windowAngle) * 0.04, 1.02, wz + Math.cos(windowAngle) * 0.04],
        [0.204, 0.42, 0.026],
        [0, windowAngle, 0],
        true,
      );
    }
  }

  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2;
    const pointAt = (latitude: number): Point => [
      x + Math.cos(latitude) * Math.sin(angle) * 0.929,
      1.63 + Math.sin(latitude) * 1.055,
      z + Math.cos(latitude) * Math.cos(angle) * 0.929,
    ];
    for (let step = 0; step < 6; step++) {
      building.beam(
        index % 3 ? "frame" : "carved",
        pointAt(step * 0.242),
        pointAt((step + 1) * 0.242),
        index % 3 ? 0.02 : 0.039,
      );
    }
  }
  building.piece(cube, "iron", [x + 0.48, 2.37, z + 0.495], [0.38, 0.28, 0.13], [-0.78, 0.73, 0]);
  building.piece(cylinder, "clay", [x + 0.51, 2.48, z + 0.52], [0.12, 0.4, 0.12], [-0.82, 0, -0.6]);
  building.piece(
    cylinder,
    "carved",
    [x + 0.632, 2.61, z + 0.63],
    [0.147, 0.054, 0.147],
    [-0.82, 0, -0.6],
  );
  building.drum("mortar", x, 2.69, z, 0.075, 0.074);
  building.pane(x, 0.55, 0.941, 0.36, 0.64);
  building.box("carved", x, 0.9, 1, 0.6, 0.075, 0.29);
  building.steps(x, 0, 1.19, 0.63);

  building.box("iron", 0.79, 1.417, -0.13, 1.03, 0.18, 0.61);
  building.box("carved", 0.79, 1.540, -0.13, 1.10, 0.065, 0.66);
  for (const slot of [0.44, 0.70, 0.96, 1.22]) {
    building.pane(slot, 1.42, 0.187, 0.201, 0.112, false, "clear");
  }
}

function office(building: Building) {
  building.box("sandstone", 0, 0.09, 0, 2.69, 0.18, 2.15);
  building.box("mortar", 0, 0.4, -0.01, 2.56, 0.48, 1.92);
  building.box("carved", 0, 0.668, 0, 2.61, 0.065, 1.99);
  building.box("frame", -0.49, 1.54, -0.13, 1.36, 1.84, 1.49);
  building.box("mortar", 0.59, 1.26, 0.05, 0.95, 1.28, 1.52);
  building.box("sandstone", -0.43, 2.65, -0.18, 1.21, 0.52, 1.34);
  building.box("roof", -0.43, 2.945, -0.18, 1.3, 0.073, 1.45);
  building.box("brick", -0.43, 2.865, -0.18, 1.25, 0.135, 1.36);
  building.box("pine", -0.48, 3.025, -0.31, 0.8, 0.12, 0.65);
  building.box("sandstone", -0.18, 3.105, -0.31, 0.15, 0.13, 0.24);
  building.box("sandstone", -0.39, 3.105, -0.31, 0.15, 0.13, 0.24);

  for (let row = 0; row < 3; row++) {
    const y = 0.93 + row * 0.52;
    for (let column = 0; column < 4; column++) {
      building.pane(
        -0.99 + column * 0.33,
        y,
        0.634,
        0.285,
        0.33,
        false,
        (row + column) % 4 ? "glass" : "amber",
      );
    }
    building.pane(0.21, y, 0.19, 0.26, 0.33, true);
    building.pane(0.21, y, -0.18, 0.26, 0.33, true);
    building.pane(0.21, y, -0.55, 0.26, 0.33, true);
    building.box("carved", -0.48, y + 0.2, -0.13, 1.485, 0.069, 1.57);
    building.box("brick", -0.215, y - 0.18, 0.74, 0.62, 0.07, 0.29);
    building.box("iron", -0.215, y - 0.08, 0.884, 0.58, 0.027, 0.024);
  }

  for (const y of [0.96, 1.46]) {
    for (let index = 0; index < 3; index++) {
      building.pane(
        0.317 + index * 0.258,
        y,
        0.82,
        0.171,
        0.29,
        false,
        index === 2 ? "clear" : "glass",
      );
      building.pane(1.073, y, -0.48 + index * 0.46, 0.32, 0.31, true);
    }
  }
  building.box("mortar", 0.63, 1.9, 0.05, 1.05, 0.13, 1.59);
  building.box("roof", 0.64, 1.974, 0.03, 0.94, 0.045, 1.51);
  building.planter(0.67, 1.99, 0.49, 0.79, 0.3);
  building.planter(0.75, 0.16, 1.055, 0.85, 0.31);
  building.pane(-0.15, 0.405, 0.962, 0.48, 0.42, false, "glass");
  building.pane(-0.84, 0.42, 0.962, 0.44, 0.31, false, "clear");
  building.steps(-0.15, 0, 1.26, 0.7);

  for (const x of [0.24, 1.03]) {
    for (const z of [-0.65, 0.13]) building.box("pine", x, 2.161, z, 0.048, 0.36, 0.048);
  }
  for (let slat = 0; slat < 7; slat++) {
    building.box("copper", 0.635, 2.349, -0.66 + slat * 0.130, 0.884, 0.046, 0.066);
  }
  building.box("frame", 0.65, 2.03, -0.7, 0.83, 0.069, 0.046);
}

function academy(building: Building) {
  building.box("sandstone", 0, 0.09, -0.11, 3.3, 0.18, 2.24);
  building.box("brick", 0, 0.83, -0.26, 2.92, 1.3, 1.75);
  building.box("mortar", 0, 0.35, -0.26, 2.97, 0.29, 1.79);
  building.box("clay", 0, 1.46, -0.26, 3.01, 0.11, 1.8);
  building.box("carved", 0, 1.53, -0.26, 3.08, 0.075, 1.86);

  // A hipped tile roof meets a cross-gabled portico.
  const roofShape: Profile = [
    [-1.6, 0],
    [1.6, 0],
    [1.34, 0.43],
    [-1.34, 0.43],
  ];
  const roof = new Shape(roofShape.map(([x, y]) => new Vector2(x, y)));
  const roofGeometry = new ExtrudeGeometry(roof, { depth: 1.85, bevelEnabled: false });
  const roofPositions = roofGeometry.attributes.position;
  for (let index = 0; index < roofPositions.count; index++) {
    if (roofPositions.getY(index) > 0.2) {
      roofPositions.setZ(index, 0.925 + (roofPositions.getZ(index) - 0.925) * 0.14);
    }
  }
  roofGeometry.computeVertexNormals();
  building.piece(roofGeometry, "clay", [0, 1.555, -1.18]);
  roofGeometry.dispose();

  for (let index = 0; index < 23; index++) {
    const x = -1.46 + index * 0.133;
    const ridgeX = x * 0.85;
    building.beam(index % 3 ? "brick" : "copper", [x, 1.58, 0.665], [ridgeX, 2.01, -0.125], 0.037);
    building.beam("brick", [x, 1.58, -1.18], [ridgeX, 2.01, -0.385], 0.035);
  }
  building.box("brick", 0, 2.011, -0.262, 2.69, 0.067, 0.29);
  building.profile(
    "carved",
    [
      [-0.84, 1.52],
      [0.84, 1.52],
      [0, 2.13],
    ],
    0,
    0,
    1.04,
    0.82,
  );
  building.profile(
    "brick",
    [
      [-0.91, 1.59],
      [0, 2.23],
      [0.91, 1.59],
      [0.83, 1.58],
      [0, 2.14],
      [-0.83, 1.58],
    ],
    0,
    0,
    1.068,
    0.9,
  );
  building.profile(
    "sandstone",
    [
      [-0.64, 1.65],
      [0.64, 1.65],
      [0, 2.073],
    ],
    0,
    0,
    1.072,
    0.025,
  );
  building.box("mortar", 0, 1.53, 0.814, 1.72, 0.1, 0.49);
  for (const x of [-0.7, -0.43, 0.43, 0.7]) {
    building.piece(stoneColumn, "carved", [x, 0.886, 0.908], [0.062, 1.16, 0.062]);
    building.drum("mortar", x, 0.32, 0.908, 0.096, 0.075);
    building.drum("mortar", x, 1.444, 0.908, 0.095, 0.065);
  }
  building.piece(cylinder, "carved", [0, 1.798, 1.092], [0.093, 0.035, 0.093], [Math.PI / 2, 0, 0]);
  building.piece(cylinder, "frame", [0, 1.798, 1.119], [0.062, 0.026, 0.062], [Math.PI / 2, 0, 0]);
  building.pane(0, 0.73, 0.623, 0.43, 0.81, false, "clear");
  building.box("mortar", 0, 0.248, 0.862, 1.56, 0.124, 0.51);
  building.steps(0, 0.09, 1.28, 1.37);

  const arch: Profile = [
    [-0.185, 0],
    [0.185, 0],
    [0.185, 0.34],
    [0.15, 0.445],
    [0.085, 0.503],
    [0, 0.52],
    [-0.085, 0.503],
    [-0.15, 0.445],
    [-0.185, 0.34],
  ];
  for (const x of [-1.16, 1.16]) {
    building.profile("mortar", arch, x, 0.76, 0.654, 0.045);
    building.profile(
      "frame",
      arch.map(([a, b]) => [a * 0.76, b * 0.82]),
      x,
      0.796,
      0.68,
      0.047,
    );
    building.pane(x, 0.952, 0.688, 0.222, 0.27, false, "clear");
    building.box("carved", x, 0.781, 0.681, 0.41, 0.051, 0.134);
    building.planter(x, 0.155, 0.888, 0.46, 0.27);
  }
  for (const z of [-0.855, -0.263, 0.315]) {
    building.pane(1.475, 0.945, z, 0.284, 0.514, true);
    building.box("mortar", 1.47, 0.671, z, 0.12, 0.048, 0.32);
  }
  for (const x of [-1.0, 1.0]) {
    building.box("brick", x, 1.819, -0.03, 0.31, 0.29, 0.31);
    building.profile("clay", [[-0.19, 0], [0, 0.17], [0.19, 0]], x, 1.96, 0.161, 0.38);
    building.pane(x, 1.849, 0.133, 0.17, 0.15, false, "clear");
  }
}

function workshop(building: Building) {
  building.box("sandstone", 0, 0.08, 0, 3.34, 0.16, 2.05);
  building.box("mortar", -0.05, 0.73, -0.05, 3.1, 1.17, 1.85);
  building.box("ochre", -0.05, 1.29, -0.05, 3.16, 0.15, 1.91);
  building.box("brick", -0.05, 0.23, -0.05, 3.14, 0.185, 1.9);
  for (let index = 0; index < 3; index++) {
    const x = -1.58 + index * 1.055;
    const height = 0.51 - index * 0.04;
    building.profile(
      "sandstone",
      [
        [0, 0],
        [1.025, 0],
        [1.025, height],
      ],
      x,
      1.34,
      0.93,
      1.94,
    );
    building.profile(
      "iron",
      [
        [0, 0],
        [1.03, height],
        [1.056, height + 0.095],
        [-0.07, 0.077],
      ],
      x,
      1.4,
      1.01,
      2.1,
    );
    building.box("glass", x + 1.035, 1.48 + height / 2, -0.07, 0.033, height - 0.225, 1.76);
    for (let rib = 0; rib < 8; rib++) {
      const z = -0.88 + rib * 0.254;
      building.beam("roof", [x - 0.006, 1.472, z], [x + 1.03, 1.49 + height, z], 0.025);
      building.box("carved", x + 1.058, 1.48 + height / 2, z, 0.034, height - 0.201, 0.028);
    }
  }
  for (const x of [-1.0, 0]) {
    building.box("iron", x, 0.644, 0.88, 0.79, 0.9, 0.108);
    building.box("frame", x, 0.64, 0.942, 0.67, 0.76, 0.035);
    for (let index = 0; index < 10; index++) {
      building.box(
        index % 3 ? "roof" : "glass",
        x,
        0.29 + index * 0.078,
        0.968,
        0.662,
        0.029,
        0.038,
      );
    }
    building.box("sandstone", x, 0.161, 0.975, 0.795, 0.055, 0.31);
    building.box("ochre", x, 0.42, 0.999, 0.155, 0.048, 0.042);
  }
  building.pane(0.99, 0.788, 0.897, 0.72, 0.475, false, "clear");
  building.box("mortar", 0.99, 0.786, 0.935, 0.038, 0.492, 0.041);
  building.box("mortar", 0.99, 0.778, 0.942, 0.752, 0.039, 0.031);
  building.box("copper", 0.98, 1.146, 0.969, 0.84, 0.067, 0.29);
  for (const z of [-0.61, -0.04, 0.56]) building.pane(1.503, 0.83, z, 0.362, 0.416, true);
  building.box("clay", 1.244, 1.994, -0.61, 0.188, 0.42, 0.185);
  building.box("iron", 1.244, 2.212, -0.61, 0.254, 0.062, 0.257);
  building.drum("brick", 1.196, 0.271, 1.12, 0.121, 0.27);
  building.drum("copper", 1.196, 0.412, 1.12, 0.128, 0.045);
  building.drum("frame", 0.938, 0.22, 1.1, 0.095, 0.165);
  for (const x of [-1.21, -0.2]) {
    building.piece(cylinder, "clay", [x, 1.572, -0.52], [0.155, 0.09, 0.155]);
    building.piece(cylinder, "sandstone", [x, 1.616, -0.52], [0.166, 0.039, 0.166]);
    building.piece(cylinder, "frame", [x, 1.641, -0.52], [0.122, 0.03, 0.122]);
  }
}

function tower(building: Building) {
  building.box("sandstone", 0, 0.085, 0, 1.96, 0.17, 1.53);
  building.box("mortar", 0.28, 0.47, 0.02, 1.27, 0.68, 1.2);
  building.box("brick", 0.28, 0.83, 0.02, 1.366, 0.18, 1.28);
  building.box("carved", 0.28, 0.929, 0.02, 1.44, 0.055, 1.36);
  building.pane(0.55, 0.575, 0.637, 0.48, 0.36, false, "clear");
  building.pane(0.004, 0.469, 0.637, 0.3, 0.54);
  building.pane(0.932, 0.545, -0.16, 0.46, 0.294, true);
  building.planter(0.61, 0.148, 0.72, 0.6, 0.25);
  building.steps(0, 0, 0.89, 0.48);
  building.box("sandstone", -0.43, 0.28, -0.14, 0.88, 0.28, 0.92);
  building.box("carved", -0.43, 0.435, -0.14, 0.9, 0.07, 0.84);
  const height = [0.47, 1.18, 1.9, 2.56, 3.18, 3.62];
  const radius = [0.39, 0.31, 0.24, 0.18, 0.118, 0.085];
  const foot = (tier: number, side: number): Point => {
    const angle = (side / 3) * Math.PI * 2 + 0.24;
    return [
      -0.43 + Math.sin(angle) * radius[tier],
      height[tier],
      -0.16 + Math.cos(angle) * radius[tier],
    ];
  };
  for (let tier = 0; tier < height.length - 1; tier++) {
    for (let side = 0; side < 3; side++) {
      const nextSide = (side + 1) % 3;
      building.beam(
        tier > 2 ? "copper" : "brick",
        foot(tier, side),
        foot(tier + 1, side),
        0.055 - tier * 0.005,
      );
      building.beam("clay", foot(tier, side), foot(tier, nextSide), 0.04);
      building.beam("copper", foot(tier, side), foot(tier + 1, nextSide), 0.025);
      building.beam("clay", foot(tier, nextSide), foot(tier + 1, side), 0.025);
    }
  }
  building.drum("clay", -0.43, 3.59, -0.16, 0.13, 0.074);
  building.drum("carved", -0.43, 3.74, -0.16, 0.026, 0.31);
  building.piece(pebble, "brick", [-0.43, 3.92, -0.16], [0.061, 0.057, 0.061]);

  const dishProfile = [
    new Vector2(0.01, -0.11),
    new Vector2(0.17, -0.091),
    new Vector2(0.3, -0.012),
    new Vector2(0.401, 0.092),
    new Vector2(0.391, 0.114),
    new Vector2(0.292, 0.011),
    new Vector2(0.17, -0.067),
    new Vector2(0.01, -0.088),
  ];
  const dish = new LatheGeometry(dishProfile, 24);
  building.beam("clay", [-0.45, 2.5, -0.14], [-0.14, 2.51, 0.17], 0.064);
  building.piece(dish, "carved", [-0.105, 2.52, 0.237], [1, 1, 1], [1.09, 0.22, -0.29]);
  building.beam("frame", [-0.092, 2.52, 0.227], [-0.029, 2.667, 0.504], 0.035);
  building.piece(pebble, "copper", [-0.029, 2.667, 0.504], [0.065, 0.057, 0.065]);
  building.piece(dish, "mortar", [-0.66, 1.99, -0.08], [0.625, 0.625, 0.625], [0.95, 0.12, 0.8]);
  dish.dispose();

  building.box("clay", 0.26, 1.0, -0.09, 1.24, 0.09, 1.01);
  building.box("iron", 0.26, 1.08, 0.421, 1.22, 0.027, 0.033);
  for (const x of [-0.31, 0.06, 0.44, 0.81]) building.box("iron", x, 1.033, 0.421, 0.022, 0.12, 0.022);
  for (const side of [-1, 1]) {
    building.beam("iron", [-0.43, 3.34, -0.16], [-0.43 + side * 0.22, 3.44, -0.16], 0.027);
    building.box("carved", -0.43 + side * 0.22, 3.51, -0.16, 0.058, 0.215, 0.045);
  }
}

const models = {
  about: welcome,
  projects: innovation,
  research: observatory,
  experience: office,
  learning: academy,
  skills: workshop,
  contact: tower,
};

export type BuildingKind = keyof typeof models;

export function createBuilding(kind: BuildingKind): Group {
  const building = new Building();
  models[kind](building);
  return building.compile();
}
