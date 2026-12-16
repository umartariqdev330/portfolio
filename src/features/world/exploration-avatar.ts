import {
  Bone,
  BoxGeometry,
  CircleGeometry,
  Color,
  Euler,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  ShaderMaterial,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  Uint16BufferAttribute,
  Vector3,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Joint = { bone: Bone; index: number };
type AvatarOptions = {
  jacket?: string;
  jacketLight?: string;
  seams?: string;
  backpack?: boolean;
  seed?: number;
};
export type AvatarPose = "walk" | "bike" | "seated";

const colors = {
  jacket: "#385c51",
  jacketLight: "#557366",
  seams: "#293f37",
  shirt: "#e6d9b9",
  trousers: "#343b42",
  trouserSeam: "#444e54",
  skin: "#c78f66",
  skinShade: "#a86c50",
  eye: "#352d27",
  hair: "#282624",
  highlight: "#47372c",
  leather: "#b07741",
  leatherLight: "#c38a4f",
  leatherShade: "#855937",
  webbing: "#635543",
  buckles: "#ecb56d",
  shoe: "#e7dfcb",
  laces: "#fff3d7",
  sole: "#777261",
};
type ColorName = keyof typeof colors;
const hipHeight = 0.875;
const thighLength = 0.438;
const shinLength = 0.427;
const ankleHeight = 0.074;

/**
 * The clothing and accessories are single-weighted to their joints. Soft overlapping
 * forms at the elbows and knees let the model keep a deliberately sculpted silhouette.
 */
function buildRig({ jacket, jacketLight, seams, backpack = true }: AvatarOptions) {
  const palette = {
    ...colors,
    jacket: jacket ?? colors.jacket,
    jacketLight: jacketLight ?? colors.jacketLight,
    seams: seams ?? colors.seams,
  };
  const bones: Bone[] = [];
  const pieces: BufferGeometry[] = [];
  const box = new BoxGeometry(1, 1, 1);
  const roundedBox = new RoundedBoxGeometry(1, 1, 1, 1, 0.2);
  const sphere = new SphereGeometry(1, 12, 8);
  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const position = new Vector3();
  const dimensions = new Vector3();
  const angle = new Euler();
  const color = new Color();

  const joint = (name: string, at: Point, parent?: Joint): Joint => {
    const bone = new Bone();
    bone.name = name;
    bone.position.set(...at);
    parent?.bone.add(bone);
    const index = bones.push(bone) - 1;
    return { bone, index };
  };

  function part(
    source: BufferGeometry,
    parent: Joint,
    tint: ColorName,
    at: Point,
    size: Point,
    angles: Point,
  ) {
    const piece = source.index ? source.toNonIndexed() : source.clone();
    matrix.compose(
      position.set(...at),
      rotation.setFromEuler(angle.set(...angles)),
      dimensions.set(...size),
    );
    piece.applyMatrix4(matrix);
    piece.applyMatrix4(parent.bone.matrixWorld);
    piece.deleteAttribute("uv");
    const count = piece.getAttribute("position").count;
    const indices = new Uint16Array(count * 4);
    const weights = new Float32Array(count * 4);
    const vertexColors = new Float32Array(count * 3);
    color.set(palette[tint]);
    for (let index = 0; index < count; index++) {
      indices[index * 4] = parent.index;
      weights[index * 4] = 1;
      color.toArray(vertexColors, index * 3);
    }
    piece.setAttribute("skinIndex", new Uint16BufferAttribute(indices, 4));
    piece.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
    piece.setAttribute("color", new Float32BufferAttribute(vertexColors, 3));
    pieces.push(piece);
  }

  const pill = (
    parent: Joint,
    tint: ColorName,
    at: Point,
    size: Point,
    angles: Point = [0, 0, 0],
  ) => part(sphere, parent, tint, at, size, angles);
  const block = (
    parent: Joint,
    tint: ColorName,
    at: Point,
    size: Point,
    angles: Point = [0, 0, 0],
  ) => part(roundedBox, parent, tint, at, size, angles);
  const trim = (
    parent: Joint,
    tint: ColorName,
    at: Point,
    size: Point,
    angles: Point = [0, 0, 0],
  ) => part(box, parent, tint, at, size, angles);

  const pelvis = joint("Pelvis", [0, hipHeight, 0]);
  const chest = joint("Chest", [0, 0.127, 0], pelvis);
  const head = joint("Head", [0, 0.414, -0.007], chest);
  const limbs = [-1, 1].map((side) => {
    const name = side === -1 ? "Left" : "Right";
    const thigh = joint(`${name} thigh`, [side * 0.113, 0.029, 0], pelvis);
    const shin = joint(`${name} shin`, [0, -thighLength, 0], thigh);
    const foot = joint(`${name} foot`, [0, -shinLength, 0], shin);
    const upperArm = joint(`${name} shoulder`, [side * 0.214, 0.324, -0.005], chest);
    const lowerArm = joint(`${name} elbow`, [0, -0.268, 0], upperArm);
    return { side, thigh, shin, foot, upperArm, lowerArm };
  });
  pelvis.bone.updateMatrixWorld(true);

  // Straight-cut trousers with a layered overshirt and visible folded collar.
  block(pelvis, "trousers", [0, 0.019, 0], [0.338, 0.191, 0.212]);
  block(pelvis, "jacket", [0, 0.121, 0], [0.371, 0.136, 0.238]);
  block(pelvis, "seams", [0, 0.071, 0], [0.349, 0.027, 0.216]);
  pill(chest, "jacket", [0, 0.179, 0], [0.196, 0.208, 0.132]);
  block(chest, "jacket", [0, 0.233, 0], [0.383, 0.239, 0.239]);
  pill(chest, "jacketLight", [0, 0.319, 0.002], [0.188, 0.061, 0.113]);
  trim(chest, "seams", [0, 0.162, -0.128], [0.013, 0.296, 0.01]);
  block(chest, "shirt", [0, 0.318, -0.115], [0.083, 0.107, 0.039]);
  block(chest, "jacketLight", [-0.053, 0.323, -0.128], [0.04, 0.102, 0.023], [0, 0, 0.41]);
  block(chest, "jacketLight", [0.053, 0.323, -0.128], [0.04, 0.102, 0.023], [0, 0, -0.41]);
  block(chest, "jacketLight", [0.11, 0.22, -0.129], [0.094, 0.062, 0.016]);
  trim(chest, "seams", [0.11, 0.238, -0.139], [0.09, 0.01, 0.008]);
  for (const height of [0.134, 0.192, 0.249]) {
    pill(chest, "buckles", [0, height, -0.135], [0.006, 0.006, 0.004]);
  }

  // A canvas daypack gives the exploration silhouette a warm focal point from behind.
  if (backpack) {
    for (const side of [-1, 1]) {
      block(
        chest,
        "webbing",
        [side * 0.119, 0.253, -0.128],
        [0.039, 0.215, 0.026],
        [0, 0, side * 0.12],
      );
      block(
        chest,
        "webbing",
        [side * 0.12, 0.339, 0.026],
        [0.042, 0.048, 0.255],
        [0, 0, side * -0.13],
      );
      block(chest, "buckles", [side * 0.133, 0.213, -0.142], [0.04, 0.021, 0.012]);
      trim(chest, "leatherShade", [side * 0.103, 0.141, 0.297], [0.01, 0.077, 0.009]);
    }
    block(chest, "leatherShade", [0, 0.168, 0.171], [0.307, 0.309, 0.178]);
    block(chest, "leather", [0, 0.184, 0.198], [0.283, 0.277, 0.149]);
    block(chest, "leatherLight", [0, 0.278, 0.222], [0.283, 0.087, 0.136], [-0.13, 0, 0]);
    block(chest, "leatherLight", [0, 0.143, 0.277], [0.224, 0.128, 0.044]);
    trim(chest, "leatherShade", [0, 0.184, 0.3], [0.199, 0.009, 0.006]);
    trim(chest, "buckles", [0.073, 0.175, 0.305], [0.015, 0.023, 0.008], [0, 0, 0.18]);
    block(chest, "webbing", [0, 0.229, 0.289], [0.043, 0.093, 0.013]);
    block(chest, "buckles", [0, 0.208, 0.3], [0.041, 0.025, 0.011]);
    block(chest, "webbing", [0, 0.327, 0.174], [0.101, 0.033, 0.038]);
    block(chest, "jacketLight", [-0.152, 0.141, 0.198], [0.049, 0.146, 0.069], [0, 0, 0.09]);
    block(chest, "seams", [-0.164, 0.215, 0.198], [0.039, 0.039, 0.054]);
  } else {
    block(chest, "shirt", [-0.11, 0.249, -0.137], [0.065, 0.042, 0.013]);
    trim(chest, "seams", [-0.11, 0.255, -0.146], [0.034, 0.007, 0.009]);
  }

  pill(chest, "skinShade", [0, 0.378, -0.007], [0.059, 0.096, 0.057]);
  pill(head, "skin", [0, 0.113, 0.002], [0.101, 0.129, 0.093]);
  pill(head, "skin", [0, 0.065, -0.027], [0.083, 0.075, 0.064]);
  pill(head, "skin", [0, 0.095, -0.09], [0.022, 0.026, 0.027], [-0.18, 0, 0]);
  pill(head, "hair", [0, 0.166, 0.016], [0.109, 0.105, 0.096]);
  pill(head, "hair", [0, 0.114, 0.059], [0.103, 0.097, 0.066], [-0.12, 0, 0]);
  pill(head, "hair", [-0.033, 0.202, -0.042], [0.078, 0.066, 0.064], [0.19, -0.12, -0.31]);
  pill(head, "highlight", [-0.041, 0.229, -0.022], [0.055, 0.024, 0.057], [-0.17, -0.19, -0.19]);
  pill(head, "hair", [0.042, 0.211, -0.049], [0.057, 0.047, 0.053], [0.1, -0.22, 0.36]);
  pill(head, "highlight", [0.034, 0.234, -0.046], [0.036, 0.013, 0.046], [0.09, -0.37, 0.34]);
  pill(head, "skinShade", [0, 0.054, -0.083], [0.025, 0.005, 0.009]);

  for (const { side, thigh, shin, foot, upperArm, lowerArm } of limbs) {
    pill(head, "skin", [side * 0.096, 0.106, 0.003], [0.019, 0.031, 0.019], [0, 0, side * 0.19]);
    pill(head, "skinShade", [side * 0.108, 0.107, -0.001], [0.009, 0.015, 0.012]);
    pill(head, "hair", [side * 0.087, 0.135, 0.004], [0.019, 0.04, 0.038], [0, 0, side * 0.11]);
    pill(head, "skinShade", [side * 0.041, 0.119, -0.079], [0.016, 0.01, 0.008]);
    pill(head, "eye", [side * 0.041, 0.12, -0.087], [0.009, 0.0055, 0.005]);
    pill(
      head,
      "highlight",
      [side * 0.042, 0.139, -0.084],
      [0.019, 0.005, 0.007],
      [0, 0, side * 0.08],
    );

    pill(thigh, "trousers", [0, -0.159, 0], [0.091, 0.252, 0.086]);
    pill(thigh, "trousers", [0, -0.335, 0], [0.072, 0.125, 0.067]);
    block(
      thigh,
      "trouserSeam",
      [side * 0.083, -0.106, -0.022],
      [0.011, 0.109, 0.038],
      [0.16, 0, side * 0.068],
    );
    pill(shin, "trouserSeam", [0, -0.035, -0.018], [0.065, 0.081, 0.062]);
    pill(shin, "trousers", [0, -0.197, 0.004], [0.067, 0.218, 0.061]);
    block(shin, "trousers", [0, -0.356, 0.004], [0.095, 0.088, 0.104]);
    block(shin, "trouserSeam", [0, -0.387, 0.005], [0.097, 0.031, 0.104]);
    block(foot, "sole", [0, -0.054, -0.045], [0.112, 0.038, 0.225]);
    block(foot, "shoe", [0, -0.023, -0.05], [0.106, 0.051, 0.216]);
    block(foot, "shoe", [0, -0.002, 0.004], [0.099, 0.064, 0.098]);
    block(foot, "webbing", [0, 0.004, 0.047], [0.066, 0.035, 0.018]);
    for (const z of [-0.079, -0.058, -0.037]) {
      trim(foot, "laces", [0, 0.006, z], [0.046, 0.007, 0.008]);
    }

    pill(upperArm, "jacketLight", [0, -0.026, 0], [0.077, 0.095, 0.078]);
    pill(upperArm, "jacket", [0, -0.127, 0.003], [0.065, 0.165, 0.067]);
    pill(lowerArm, "jacket", [0, -0.12, -0.002], [0.052, 0.144, 0.055]);
    block(lowerArm, "seams", [0, -0.219, -0.001], [0.079, 0.041, 0.082]);
    pill(lowerArm, "skin", [0, -0.269, -0.001], [0.048, 0.061, 0.045]);
    pill(
      lowerArm,
      "skinShade",
      [-side * 0.036, -0.253, -0.019],
      [0.017, 0.033, 0.022],
      [0, 0, side * 0.24],
    );
  }

  const geometry = mergeGeometries(pieces);
  for (const piece of [...pieces, sphere, box, roundedBox]) piece.dispose();
  const person = new SkinnedMesh(
    geometry,
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.83,
    }),
  );
  person.name = "Campus visitor";
  person.castShadow = true;
  person.receiveShadow = true;
  person.add(pelvis.bone);
  person.updateMatrixWorld(true);
  person.bind(new Skeleton(bones));
  // The small rig always shares the player's vicinity and does not need a per-frame skin bounds test.
  person.frustumCulled = false;
  return { person, pelvis: pelvis.bone, chest: chest.bone, head: head.bone, limbs };
}

function contactShadow() {
  const shadow = new Mesh(
    new CircleGeometry(0.53, 20),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 localPosition;
      void main() {
        localPosition = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `
      varying vec2 localPosition;
      void main() {
        float shade = 1.0 - smoothstep(0.05, 0.53, length(localPosition));
        gl_FragColor = vec4(0.12, 0.13, 0.10, shade * shade * 0.27);
      }`,
    }),
  );
  shadow.name = "Visitor ground shadow";
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.013;
  shadow.scale.y = 0.77;
  return shadow;
}

export function createAvatar(options: AvatarOptions = {}) {
  const group = new Group();
  group.name = "Player";
  const { person, pelvis, chest, head, limbs } = buildRig(options);
  const shadow = contactShadow();
  group.add(shadow, person);
  let cadencePhase = 0;
  let pedalPhase = 0;
  let breathing = options.seed ?? 0;
  let motionSpeed = 0;
  let reach = 0;

  function placeLeg(limb: (typeof limbs)[number], base: number, z: number, y: number, flex: number) {
    const down = base + 0.029 - y;
    const legDistance = Math.min(thighLength + shinLength - 0.0015, Math.hypot(z, down));
    const knee = -Math.acos(
      MathUtils.clamp(
        (legDistance ** 2 - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength),
        -1,
        1,
      ),
    );
    const hip =
      Math.atan2(-z, down) -
      Math.atan2(shinLength * Math.sin(knee), thighLength + shinLength * Math.cos(knee));
    limb.thigh.bone.rotation.x = hip;
    limb.shin.bone.rotation.x = knee;
    limb.foot.bone.rotation.x = -hip - knee + flex;
  }

  function animate(delta: number, speed: number, interacting: boolean, reducedMotion = false, pose: AvatarPose = "walk") {
    const dt = MathUtils.clamp(delta, 0, 0.075);
    breathing += dt;
    motionSpeed = MathUtils.damp(motionSpeed, Math.max(0, speed), 12, dt);
    reach = MathUtils.damp(reach, interacting ? 1 : 0, interacting ? 15 : 8, dt);

    if (pose !== "walk") {
      const riding = pose === "bike";
      const bodyOffset = riding ? 0.235 : 0;
      const base = riding ? 1.01 : 0.565;
      person.position.z = bodyOffset;
      pelvis.position.y = base;
      pelvis.rotation.y = 0;
      chest.rotation.set(riding ? -0.46 : -0.045, 0, 0);
      chest.position.y = 0.127;
      head.rotation.set(riding ? 0.27 : 0.035, 0, 0);
      shadow.scale.x = riding ? 1.05 : 1;
      shadow.position.z = riding ? 0 : 0.045;
      if (riding && !reducedMotion) pedalPhase = (pedalPhase + dt * Math.max(0, speed) * 1.09) % (Math.PI * 2);
      for (const limb of limbs) {
        const pedal = pedalPhase + (limb.side < 0 ? Math.PI : 0);
        const footZ = riding ? -0.02 + Math.cos(pedal) * 0.155 - bodyOffset : -0.25;
        const footY = riding ? 0.495 - Math.sin(pedal) * 0.155 : ankleHeight;
        placeLeg(limb, base, footZ, footY, 0);
        limb.upperArm.bone.rotation.set(riding ? 0.65 : 0.48, 0, limb.side * 0.15);
        limb.lowerArm.bone.rotation.x = riding ? 0.28 : 0.87;
      }
      return;
    }
    person.position.z = 0;
    pedalPhase = 0;

    const movement = MathUtils.smoothstep(motionSpeed, 0.045, 1.25);
    const running = MathUtils.smoothstep(motionSpeed, 2.5, 4.35);
    const cadence =
      MathUtils.lerp(0.47, 1, movement) *
      MathUtils.lerp(1.24, 2.42, MathUtils.smoothstep(motionSpeed, 0, 5.1));
    const stance = MathUtils.lerp(0.62, 0.52, running);
    const travel = Math.min(0.46, (stance * motionSpeed) / (cadence * 2));
    const lift = MathUtils.lerp(0.118, 0.248, running) * movement;
    if (motionSpeed > 0.025) cadencePhase = (cadencePhase + cadence * dt) % 1;
    const cycle = cadencePhase * Math.PI * 2;
    const idle = reducedMotion ? 0 : (1 - movement) * (1 - reach);
    const weightShift = Math.sin(breathing * 0.71) * idle;
    const glance = Math.sin(breathing * 0.91) * Math.sin(breathing * 0.22) * idle;
    const base =
      hipHeight -
      running * 0.037 -
      movement * 0.028 +
      MathUtils.lerp(0.003, 0.026, running) * movement * Math.cos(cycle * 2 + Math.PI) -
      (0.003 + weightShift * 0.002) * idle;

    pelvis.position.y = base;
    pelvis.rotation.y = Math.sin(cycle) * 0.082 * movement;
    chest.rotation.x = -0.014 - movement * 0.045 - running * 0.13 - reach * 0.052;
    chest.rotation.y =
      -Math.sin(cycle) * (0.19 + running * 0.1) * movement - reach * 0.16 + glance * 0.035;
    chest.rotation.z = Math.sin(cycle) * -0.032 * movement + weightShift * 0.026;
    chest.position.y = 0.127 + Math.sin(breathing * 2.6) * 0.003 * idle;
    head.rotation.x =
      0.035 +
      running * 0.085 -
      reach * 0.075 +
      Math.sin(cycle * 2) * 0.018 * movement -
      glance * 0.04;
    head.rotation.y = -chest.rotation.y * 0.49 + glance * 0.16;
    shadow.scale.x = 1 + movement * 0.085;
    shadow.position.z = running * -0.045;

    for (const limb of limbs) {
      const { side, upperArm, lowerArm } = limb;
      // In stance the shoe moves backwards relative to the character at travel speed.
      // A smooth retracing arc clears the ground during the other half of the cycle.
      const phase = (cadencePhase + (side === 1 ? 0.5 : 0)) % 1;
      const swing = MathUtils.clamp((phase - stance) / (1 - stance), 0, 1);
      const z =
        phase < stance
          ? MathUtils.lerp(-travel, travel, phase / stance)
          : MathUtils.lerp(travel, -travel, MathUtils.smoothstep(swing, 0, 1));
      const footY = ankleHeight + lift * Math.sin(swing * Math.PI);
      placeLeg(limb, base, z, footY, -Math.sin(swing * Math.PI * 2) * 0.16 * movement);

      const counterSwing = Math.sin(phase * Math.PI * 2 - 0.24);
      const handReach = side === 1 ? reach : 0;
      upperArm.bone.rotation.x =
        counterSwing * (0.43 + running * 0.24) * movement * (1 - handReach) + handReach * 1.03;
      upperArm.bone.rotation.z = side * (0.1 + running * 0.06 + handReach * 0.12);
      lowerArm.bone.rotation.x =
        0.14 +
        movement * 0.22 +
        running * 0.55 +
        Math.max(0, counterSwing) * 0.21 * movement +
        handReach * 0.34;
    }
  }

  animate(0, 0, false);
  return { group, animate };
}
