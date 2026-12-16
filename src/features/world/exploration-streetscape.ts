import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import type { SceneryCollider } from "./environment";
import { campusSign, createCampusSign, drawCampusMonogram } from "./exploration-brand";

type Point = [number, number, number];
const campusWalkwayX = 4.05;
const campusWalkwayWidth = 4.18;
const southWalkwayStart = 36.01;
export const campusWalkwayEnd = 43.27;
const roadCurbs = [
  { x: -46.8, z: 30.14, width: 22.4, depth: 0.33, height: 0.105 },
  { x: -9.1, z: 30.14, width: 20.8, depth: 0.33, height: 0.105 },
  { x: 26.9, z: 30.14, width: 41.25, depth: 0.33, height: 0.105 },
  { x: -23.05, z: 36.22, width: 49.9, depth: 0.3, height: 0.09 },
  { x: 27.1, z: 36.22, width: 41.8, depth: 0.3, height: 0.09 },
];

const colors = {
  road: "#777b6d",
  parking: "#8e8a76",
  stone: "#c7b18a",
  paving: "#dcc7a0",
  joints: "#c6b494",
  border: "#b39872",
  ink: "#35483d",
  steel: "#829087",
  wood: "#946849",
  brass: "#b98b5d",
  paint: "#e5d8b7",
  leaf: "#798453",
  petal: "#c59170",
  canvas: "#c3a37c",
};

function makeWayfinding() {
  return createCampusSign(512, 640, (ink) => {
    drawCampusMonogram(ink, 33, 35, 51);
    ink.fillStyle = campusSign.brass;
    ink.font = "600 25px system-ui";
    ink.fillText("CAMPUS DIRECTORY", 107, 68);
    const directions = [
      ["↖", "Welcome Pavilion", "Reception and orientation"],
      ["↑", "Confluence", "Reflection court"],
      ["↖", "AI & Research", "North courtyard"],
      ["↗", "Learning & Careers", "East gardens"],
    ];
    directions.forEach(([arrow, title, caption], index) => {
      const y = 157 + index * 126;
      ink.fillStyle = campusSign.brass;
      ink.font = "600 48px system-ui";
      ink.fillText(arrow, 36, y + 29);
      ink.fillStyle = campusSign.parchment;
      ink.font = "600 33px Georgia";
      ink.fillText(title, 108, y + 5);
      ink.fillStyle = campusSign.sage;
      ink.font = "25px system-ui";
      ink.fillText(caption, 110, y + 42);
      if (index < directions.length - 1) {
        ink.fillStyle = "#708575";
        ink.fillRect(35, y + 69, 440, 2);
      }
    });
  });
}

export function createCampusStreetscape() {
  const group = new Group();
  group.name = "Campus streets and courtyards";
  const colliders: SceneryCollider[] = [];
  const geometries = {
    box: new BoxGeometry(),
    cylinder: new CylinderGeometry(0.5, 0.5, 1, 8),
    ring: new TorusGeometry(0.435, 0.065, 5, 16),
    leaves: new IcosahedronGeometry(0.5, 0),
  };
  type Shape = keyof typeof geometries;
  const stamps = new Map<
    string,
    { shape: Shape; shadow: boolean; parts: { matrix: Object3D["matrix"]; tint: string }[] }
  >();
  const pose = new Object3D();
  const first = new Vector3();
  const second = new Vector3();
  const normal = new Vector3(0, 1, 0);
  const direction = new Vector3();

  function stamp(shape: Shape, tint: string, shadow: boolean) {
    pose.updateMatrix();
    const key = `${shape}/${shadow}`;
    const batch = stamps.get(key) ?? { shape, shadow, parts: [] };
    batch.parts.push({ matrix: pose.matrix.clone(), tint });
    stamps.set(key, batch);
  }

  function place(shape: Shape, tint: string, at: Point, dimensions: Point, shadow = true, yaw = 0) {
    pose.position.set(...at);
    pose.scale.set(...dimensions);
    pose.rotation.set(0, yaw, 0);
    stamp(shape, tint, shadow);
  }

  function span(shape: Shape, tint: string, a: Point, b: Point, width: number, depth: number) {
    first.set(...a);
    second.set(...b);
    direction.subVectors(second, first);
    pose.scale.set(width, direction.length(), depth);
    pose.position.addVectors(first, second).multiplyScalar(0.5);
    pose.quaternion.setFromUnitVectors(normal, direction.normalize());
    stamp(shape, tint, true);
  }

  const rod = (tint: string, a: Point, b: Point, diameter: number) =>
    span("cylinder", tint, a, b, diameter, diameter);

  const tile = (tint: string, x: number, z: number, width: number, depth: number, top: number) =>
    place("box", tint, [x, top - 0.017, z], [width, 0.034, depth], false);

  function signFace(
    texture: ReturnType<typeof createCampusSign>,
    width: number,
    height: number,
    position: Point,
  ) {
    const sign = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    sign.position.set(...position);
    group.add(sign);
  }

  // A campus service street connects the approaches without changing the pedestrian entrances.
  tile(colors.road, 0, 33.1, 116, 5.85, 0.03);
  tile(colors.parking, -27.6, 28.65, 16, 3.1, 0.035);
  for (const { x, z, width, depth, height } of roadCurbs) {
    tile(colors.stone, x, z, width, depth, height);
  }
  for (let index = -12; index <= 13; index++) {
    const x = index * 4.15;
    if (Math.abs(x - 4.05) > 3.6) tile(colors.paint, x, 33.12, 1.55, 0.09, 0.034);
  }
  for (let index = -3; index <= 3; index++) {
    const x = 4.05 + index * 0.476;
    tile(colors.paint, x, 33.12, 0.29, 4.66, 0.036);
  }
  tile("#b49a72", 4.05, 30.22, 3.92, 0.37, 0.052);
  tile("#b49a72", 4.05, 35.93, 3.92, 0.37, 0.052);

  // Terracotta joints and alternating borders give the entrance a distinct paving pattern.
  tile(colors.paving, campusWalkwayX, 28.29, campusWalkwayWidth, 3.63, 0.067);
  tile(
    colors.paving,
    campusWalkwayX,
    (southWalkwayStart + campusWalkwayEnd) / 2,
    campusWalkwayWidth,
    campusWalkwayEnd - southWalkwayStart,
    0.067,
  );
  for (let index = 0; index < 8; index++) {
    const z = 26.69 + index * 0.448;
    tile(colors.joints, 4.05, z, 4.16, 0.026, 0.071);
  }
  for (const side of [-1, 1]) {
    tile(colors.border, 4.05 + side * 1.93, 28.29, 0.09, 3.63, 0.072);
    tile(colors.border, 4.05 + side * 1.93, 39.64, 0.09, 7.26, 0.072);
  }

  // Sandstone piers and a timber lintel identify the pedestrian entrance from the street.
  const gate = { x: 3.77, z: 24.18 };
  for (const side of [-1, 1]) {
    const x = gate.x + side * 3.15;
    place("box", colors.border, [x, 0.195, gate.z], [1.04, 0.39, 1.15]);
    place("box", colors.stone, [x, 0.433, gate.z], [0.94, 0.10, 1.03]);
    place("box", colors.stone, [x, 2.17, gate.z], [0.70, 3.44, 0.78]);
    for (const y of [0.65, 1.16, 3.42]) {
      place("box", colors.border, [x, y, gate.z], [0.714, 0.046, 0.793]);
    }
    place("box", colors.stone, [x, 3.85, gate.z], [0.92, 0.24, 1.0]);
    place("box", colors.wood, [x, 4.04, gate.z], [1.0, 0.15, 1.02]);
    place("box", colors.ink, [x, 2.72, gate.z + 0.407], [0.29, 0.66, 0.075]);
    place("box", colors.brass, [x, 2.73, gate.z + 0.453], [0.11, 0.4, 0.035]);
    colliders.push({
      minX: x - 0.52,
      maxX: x + 0.52,
      minZ: gate.z - 0.575,
      maxZ: gate.z + 0.575,
      height: 4.08,
    });
  }
  place("box", colors.ink, [gate.x, 4.02, gate.z], [7.28, 0.57, 0.69]);
  place("box", colors.brass, [gate.x, 4.35, gate.z], [7.44, 0.10, 0.80]);
  place("box", colors.wood, [gate.x, 4.43, gate.z], [7.11, 0.085, 0.74]);
  signFace(
    createCampusSign(880, 108, (ink) => {
      drawCampusMonogram(ink, 23, 24, 61);
      ink.fillStyle = campusSign.border;
      ink.fillRect(112, 28, 2, 54);
      ink.fillStyle = campusSign.parchment;
      ink.font = "600 38px Georgia";
      ink.fillText("Engineering Campus", 146, 69);
      ink.fillStyle = campusSign.brass;
      ink.font = "600 25px system-ui";
      ink.fillText("SOUTH ENTRANCE", 600, 66);
    }),
    4.5,
    0.49,
    [gate.x, 4.02, gate.z + 0.35],
  );

  // Five bronze and patinated ribs meet above the basin on the existing pond footprint.
  const monumentX = -6.9;
  const monumentZ = -0.85;
  const landmarkPoint = (x: number, y: number, z: number): Point => [monumentX + x, y, monumentZ + z];
  place("cylinder", colors.border, landmarkPoint(0, 0.245, 0), [6.04, 0.19, 3.76]);
  place("cylinder", colors.stone, landmarkPoint(0, 0.455, 0), [5.66, 0.24, 3.40]);
  const crown = landmarkPoint(1.22, 6.12, 0.10);
  const lowerJunction = landmarkPoint(-1.34, 3.46, -0.45);
  const upperJunction = landmarkPoint(-0.26, 5.48, 0.04);
  const eastJunction = landmarkPoint(1.83, 3.47, 0.55);
  const rearJunction = landmarkPoint(0.45, 4.62, -1.08);
  const copper = "#94664c";
  const patina = "#4f7063";
  const brass = "#bb9258";
  const ribs = [
    [patina, landmarkPoint(-2.23, 0.57, -0.38), lowerJunction, upperJunction],
    [copper, landmarkPoint(-1.18, 0.57, 0.98), landmarkPoint(-1.85, 2.48, 0.48), lowerJunction],
    [patina, landmarkPoint(0.08, 0.57, -1.23), landmarkPoint(0.91, 2.71, -1.04), rearJunction],
    [copper, landmarkPoint(1.07, 0.57, 0.93), landmarkPoint(0.48, 2.84, 0.95), eastJunction],
    [patina, landmarkPoint(2.35, 0.57, -0.27), eastJunction, crown],
  ] as const;
  for (const [tint, foot, knee, apex] of ribs) {
    place("cylinder", colors.border, foot, [0.46, 0.16, 0.46]);
    span("box", tint, foot, knee, 0.28, 0.25);
    span("box", tint, knee, apex, 0.28, 0.25);
  }
  for (const [a, b] of [
    [lowerJunction, rearJunction],
    [rearJunction, eastJunction],
    [eastJunction, upperJunction],
    [rearJunction, upperJunction],
    [upperJunction, crown],
    [rearJunction, crown],
  ] as const) rod(brass, a, b, 0.11);
  for (const junction of [lowerJunction, upperJunction, eastJunction, rearJunction]) {
    place("leaves", brass, junction, [0.37, 0.37, 0.37]);
  }
  place("leaves", brass, crown, [0.84, 0.84, 0.84], true, 0.7);
  const plaque = { x: -10.33, z: 2.4 };
  place("box", colors.border, [plaque.x, 0.43, plaque.z], [2.29, 0.74, 0.4]);
  place("box", colors.ink, [plaque.x, 0.94, plaque.z], [2.28, 0.46, 0.16]);
  signFace(
    createCampusSign(672, 142, (ink) => {
      ink.textAlign = "center";
      ink.fillStyle = campusSign.brass;
      ink.font = "48px Georgia";
      ink.fillText("Confluence", 336, 68);
      ink.fillStyle = campusSign.parchment;
      ink.font = "21px system-ui";
      ink.fillText("AI · Research · Software · Education · Innovation", 336, 104);
    }),
    2.15,
    0.42,
    [plaque.x, 0.94, plaque.z + 0.085],
  );

  for (let index = 0; index < 4; index++) {
    const x = -34.2 + 4.38 * index;
    tile(colors.paint, x, 28.57, 0.072, 2.58, 0.043);
    tile(colors.stone, x + 2.19, 27.22, 1.38, 0.2, 0.115);
  }
  for (const x of [-36.2, -19.2]) {
    tile(colors.border, x, 28.5, 0.22, 2.88, 0.108);
  }
  for (const [x, body] of [
    [-31.95, "#56736c"],
    [-23.2, "#a66c4f"],
  ] as const) {
    const z = 28.66;
    place("box", body, [x, 0.67, z], [3.34, 0.49, 1.52]);
    place("box", colors.ink, [x - 0.17, 1.04, z], [1.6, 0.38, 1.34]);
    place("box", body, [x - 0.16, 1.235, z], [1.64, 0.065, 1.35]);
    for (const side of [-1, 1]) {
      place("box", "#c6ba9b", [x + side * 1.67, 0.58, z], [0.08, 0.11, 1.29]);
      place("box", "#e5bf88", [x + 1.58, 0.79, z + side * 0.57], [0.2, 0.12, 0.24]);
      for (const axle of [-1, 1]) {
        place("ring", "#454b41", [x + axle * 1.13, 0.36, z + side * 0.73], [0.68, 0.68, 1.6]);
        rod(
          colors.steel,
          [x + axle * 1.13, 0.36, z + side * 0.72],
          [x + axle * 1.13, 0.36, z + side * 0.79],
          0.35,
        );
      }
    }
    colliders.push({ minX: x - 1.75, maxX: x + 1.75, minZ: z - 0.79, maxZ: z + 0.79, height: 1.3 });
  }

  const racksX = -11.9;
  const racksZ = 24.8;
  tile(colors.paving, racksX, racksZ, 4.8, 2.67, 0.071);
  for (const offset of [-1.95, -0.65, 0.65, 1.95]) {
    const x = racksX + offset;
    rod(colors.steel, [x - 0.34, 0.08, racksZ], [x - 0.34, 0.64, racksZ], 0.075);
    rod(colors.steel, [x + 0.34, 0.08, racksZ], [x + 0.34, 0.64, racksZ], 0.075);
    rod(colors.steel, [x - 0.34, 0.64, racksZ], [x + 0.34, 0.64, racksZ], 0.075);
  }
  for (const [offset, depth, frame] of [
    [-0.95, 0.36, "#6d8a83"],
    [0.92, -0.43, "#b77b56"],
  ] as const) {
    const x = racksX + offset;
    const z = racksZ + depth;
    const back: Point = [x - 0.63, 0.393, z];
    const front: Point = [x + 0.63, 0.393, z];
    const seat: Point = [x - 0.24, 0.96, z];
    const pedal: Point = [x - 0.08, 0.48, z];
    const neck: Point = [x + 0.47, 0.92, z];
    place("ring", colors.ink, back, [0.65, 0.65, 0.52]);
    place("ring", colors.ink, front, [0.65, 0.65, 0.52]);
    for (const [from, to] of [
      [back, seat],
      [back, pedal],
      [seat, pedal],
      [seat, neck],
      [pedal, neck],
      [neck, front],
    ]) {
      rod(frame, from, to, 0.046);
    }
    for (const wheel of [back, front]) {
      rod(colors.steel, [wheel[0], 0.13, z], [wheel[0], 0.656, z], 0.018);
      rod(colors.steel, [wheel[0] - 0.264, 0.393, z], [wheel[0] + 0.264, 0.393, z], 0.018);
    }
    rod(colors.steel, neck, [x + 0.37, 1.084, z], 0.042);
    rod(colors.ink, [x + 0.37, 1.09, z - 0.22], [x + 0.37, 1.09, z + 0.22], 0.04);
    place("box", colors.ink, [seat[0] - 0.03, seat[1] + 0.06, seat[2]], [0.22, 0.06, 0.14]);
  }
  colliders.push({
    minX: racksX - 2.31,
    maxX: racksX + 2.31,
    minZ: racksZ - 0.55,
    maxZ: racksZ + 0.48,
    height: 1.13,
  });

  // A pair of study tables sits off the main walk.
  const studyX = -16.6;
  const studyZ = 25.25;
  tile(colors.stone, studyX, studyZ, 5.8, 4.1, 0.072);
  for (const offset of [-1.34, 1.34]) {
    const x = studyX + offset;
    for (const side of [-1, 1]) {
      place("box", colors.ink, [x + side * 0.59, 0.43, studyZ], [0.085, 0.76, 0.9]);
      place("box", colors.wood, [x, 0.5, studyZ + side * 0.64], [1.57, 0.085, 0.24]);
    }
    for (const slat of [-1, 0, 1])
      place("box", colors.wood, [x, 0.8, studyZ + slat * 0.221], [1.6, 0.08, 0.209]);
    place("box", colors.canvas, [x + 0.15, 0.855, studyZ - 0.12], [0.21, 0.029, 0.29], true, 0.12);
    place("box", colors.ink, [x - 0.34, 0.855, studyZ + 0.15], [0.25, 0.035, 0.17], true, -0.25);
    colliders.push({
      minX: x - 0.81,
      maxX: x + 0.81,
      minZ: studyZ - 0.78,
      maxZ: studyZ + 0.78,
      height: 0.85,
    });
  }

  function planter(x: number, z: number) {
    place("cylinder", "#ab785c", [x, 0.39, z], [0.82, 0.65, 0.82]);
    place("cylinder", "#ba8d6a", [x, 0.7, z], [0.89, 0.1, 0.89]);
    place("cylinder", "#6c5f47", [x, 0.756, z], [0.73, 0.018, 0.73], false);
    for (let index = 0; index < 6; index++) {
      const angle = index * 2.4;
      const px = x + 0.24 * Math.cos(angle);
      const pz = z + 0.24 * Math.sin(angle);
      const y = 0.84 + (index % 3) * 0.105;
      place("leaves", colors.leaf, [px, y, pz], [0.28, 0.35, 0.21], true, angle);
      if (index % 2 === 0) place("leaves", colors.petal, [px, y + 0.14, pz], [0.14, 0.12, 0.14]);
    }
    colliders.push({
      minX: x - 0.43,
      maxX: x + 0.43,
      minZ: z - 0.43,
      maxZ: z + 0.43,
      height: 1.06,
    });
  }

  planter(studyX - 2.45, studyZ - 1.47);
  planter(studyX + 2.43, studyZ - 1.47);
  planter(-5.91, 23.28);
  planter(7.85, 26.04);

  const wayX = 7.56;
  const wayZ = 25.7;
  for (const side of [-1, 1])
    place("box", colors.ink, [wayX + side * 0.61, 1.12, wayZ], [0.095, 2.24, 0.096]);
  place("box", colors.wood, [wayX, 1.48, wayZ], [1.24, 1.57, 0.09]);
  signFace(makeWayfinding(), 1.16, 1.45, [wayX, 1.48, wayZ + 0.05]);
  colliders.push({
    minX: wayX - 0.68,
    maxX: wayX + 0.68,
    minZ: wayZ - 0.09,
    maxZ: wayZ + 0.09,
    height: 2.27,
  });

  const shared = new MeshStandardMaterial({ roughness: 0.9 });
  const color = new Color();
  for (const { parts, shadow, shape } of stamps.values()) {
    const mesh = new InstancedMesh(geometries[shape], shared, parts.length);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parts.forEach(({ matrix, tint }, index) => {
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color.set(tint));
    });
    group.add(mesh);
  }

  return {
    group,
    colliders,
    groundHeight(x: number, z: number) {
      if (z >= 29.97 && z <= 36.37) {
        const curb = roadCurbs.find(
          (edge) =>
            Math.abs(x - edge.x) <= edge.width / 2 && Math.abs(z - edge.z) <= edge.depth / 2,
        );
        if (curb) return curb.height;
      }
      const onWalkway = Math.abs(x - campusWalkwayX) <= campusWalkwayWidth / 2;
      const northWalkway = z >= 26.47 && z <= 30.1;
      const southWalkway = z >= southWalkwayStart && z <= campusWalkwayEnd;
      if (onWalkway && (northWalkway || southWalkway)) return 0.07;
      if (Math.abs(x) < 58 && z >= 30.18 && z <= 36.02) return 0.036;
      if (Math.abs(x + 27.6) <= 8 && Math.abs(z - 28.65) <= 1.55) return 0.035;
      if (Math.abs(x + 11.9) <= 2.4 && Math.abs(z - 24.8) <= 1.33) return 0.07;
      if (Math.abs(x + 16.6) <= 2.9 && Math.abs(z - 25.25) <= 2.05) return 0.072;
      return 0;
    },
  };
}
