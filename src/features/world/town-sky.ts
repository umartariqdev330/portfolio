import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  LineSegments,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { damp } from "./exploration-motion";

export type TownClockMode = "auto" | "day" | "evening" | "night" | "sunrise" | "golden";
export type TownWeather = "clear" | "partly-cloudy" | "overcast" | "rain" | "fog";
export type TownDayPeriod = "Dawn" | "Sunrise" | "Morning" | "Midday" | "Afternoon" | "Golden hour" | "Sunset" | "Dusk" | "Midnight";

export type TownAtmosphere = {
  hour: number;
  period: TownDayPeriod;
  sunDirection: Vector3;
  moonDirection: Vector3;
  lightDirection: Vector3;
  lightColor: Color;
  haze: Color;
  ambient: number;
  key: number;
  darkness: number;
  fogNear: number;
  fogFar: number;
  legacyLighting: "day" | "evening" | "night";
  weather: TownWeather;
};

const hours: Record<Exclude<TownClockMode, "auto">, number> = {
  sunrise: 6.53,
  day: 12.45,
  golden: 16.92,
  evening: 17.82,
  night: 22.15,
};
const periods: readonly (readonly [hour: number, period: TownDayPeriod])[] = [
  [21, "Midnight"], [18.45, "Dusk"], [17.45, "Sunset"], [16, "Golden hour"],
  [13.6, "Afternoon"], [10.5, "Midday"], [7.2, "Morning"], [6.15, "Sunrise"], [5, "Dawn"],
];

const weatherProfiles = {
  clear: { cover: 0.12, rain: 0, fog: 0, clouds: 0.58 },
  "partly-cloudy": { cover: 0.27, rain: 0, fog: 0.08, clouds: 0.94 },
  overcast: { cover: 0.78, rain: 0, fog: 0.13, clouds: 0.91 },
  rain: { cover: 0.82, rain: 1, fog: 0.26, clouds: 0.9 },
  fog: { cover: 0.33, rain: 0, fog: 0.92, clouds: 0.5 },
} satisfies Record<TownWeather, Record<string, number>>;

const dayHorizon = new Color("#dae3dd");
const dayZenith = new Color("#719cc0");
const duskHorizon = new Color("#edba97");
const duskZenith = new Color("#7082a8");
const nightHorizon = new Color("#334e66");
const nightZenith = new Color("#14243f");
const overcastColor = new Color("#9babb6");
const clearLight = new Color("#fff1da");
const warmLight = new Color("#ffd0a0");
const moonlight = new Color("#b5cdf6");
const mix = (a: number, b: number, fraction: number) => a + (b - a) * fraction;
const circleHour = (value: number) => ((value % 24) + 24) % 24;
const smooth = (min: number, max: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
};
export const townDaySeconds = 18 * 60;

function sunArc(hour: number, output: Vector3) {
  const angle = (hour - 6) * Math.PI / 12;
  const bearing = Math.cos(angle);
  return output.set(bearing * 0.89, Math.sin(angle) * 1.12, bearing * 0.46 - 0.25).normalize();
}

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

const skyVertex = /* glsl */ `
  varying vec3 look;
  void main() {
    look = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 haze, zenith, sun, moon, sunColor;
  uniform float warmth, daylight, moonlight, cover;
  varying vec3 look;
  void main() {
    vec3 dir = normalize(look);
    float st = dot(dir, sun);
    float mt = dot(dir, moon);
    vec3 sky = mix(haze, zenith, pow(max(dir.y, 0.0), 0.57));
    sky *= mix(0.76, 1.0, smoothstep(-0.5, 0.0, dir.y));
    float saffron = warmth * pow(max(st, 0.0), 5.0) * (1.0 - smoothstep(0.0, 0.65, abs(dir.y)));
    sky += vec3(0.29, 0.12, 0.048) * saffron * (1.0 - cover);
    float sunDisc = smoothstep(0.99963, 0.99978, st);
    float glow = pow(max(st, 0.0), 74.0) * 0.16;
    sky += sunColor * (sunDisc * 1.4 + glow) * daylight * (1.0 - cover * 0.9);
    float moonDisc = smoothstep(0.99962, 0.99976, mt);
    if (moonDisc > 0.0) {
      vec3 side = normalize(cross(moon, vec3(0.0, 1.0, 0.01)));
      vec2 crater = vec2(dot(dir, side), dot(dir, cross(side, moon))) * 38.0;
      float a = 1.0 - smoothstep(0.13, 0.21, distance(crater, vec2(-0.29, -0.26)));
      float b = 1.0 - smoothstep(0.11, 0.24, distance(crater, vec2(0.28, 0.13)));
      float c = 1.0 - smoothstep(0.10, 0.17, distance(crater, vec2(-0.19, 0.36)));
      vec3 lunar = vec3(0.68, 0.78, 0.92) * (1.0 - a * 0.23 - b * 0.18 - c * 0.13);
      sky = mix(sky, lunar, moonDisc * moonlight * (1.0 - cover * 0.74));
    }
    sky += vec3(0.05, 0.073, 0.125) * pow(max(mt, 0.0), 100.0) * moonlight;
    gl_FragColor = vec4(sky, 1.0);
    #include <colorspace_fragment>
  }
`;

function createStars() {
  const random = randomSequence(339);
  const geometry = new BufferGeometry();
  const count = 960;
  const points = new Float32Array(count * 3);
  const brilliance = new Float32Array(count);
  for (let index = 0; index < count; index++) {
    const y = 0.055 + random() * 0.944;
    const angle = random() * Math.PI * 2;
    const horizontal = Math.sqrt(1 - y * y) * 176;
    points.set([Math.cos(angle) * horizontal, y * 176, Math.sin(angle) * horizontal], index * 3);
    brilliance[index] = 0.22 + random() ** 3 * 0.78;
  }
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setAttribute("brilliance", new BufferAttribute(brilliance, 1));
  const material = new ShaderMaterial({
    uniforms: { fade: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float brilliance;
      varying float bright;
      void main() {
        bright = brilliance;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 1.2 + brilliance * 1.7;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float bright;
      uniform float fade;
      void main() {
        float spot = 1.0 - smoothstep(0.09, 0.52, distance(gl_PointCoord, vec2(0.5)));
        gl_FragColor = vec4(mix(vec3(0.55, 0.68, 0.86), vec3(0.97, 0.92, 0.8), bright), fade * bright * spot);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const group = new Points(geometry, material);
  group.frustumCulled = false;
  group.renderOrder = -20;
  return group;
}

function createClouds() {
  const random = randomSequence(719);
  const geometry = new PlaneGeometry(1, 1);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new Color("#e7ecec") }, shade: { value: new Color("#92a4b5") }, opacity: { value: 0.58 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float variant;
      void main() {
        vUv = uv;
        variant = fract(sin(instanceMatrix[3].x * 14.12 + instanceMatrix[3].z * 3.1) * 81.8);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying float variant;
      uniform vec3 tint, shade;
      uniform float opacity;
      float puff(vec2 p, vec2 center, vec2 radius) {
        return 1.0 - smoothstep(0.69, 1.0, length((p - center) / radius));
      }
      void main() {
        vec2 p = vUv - 0.5;
        float form = puff(p, vec2(0.0, -0.10), vec2(0.47, 0.18));
        form = max(form, puff(p, vec2(-0.27, -0.04), vec2(0.18, 0.17)));
        form = max(form, puff(p, vec2(-0.12, 0.035), vec2(0.24, 0.235 + variant * 0.075)));
        form = max(form, puff(p, vec2(0.13, 0.02), vec2(0.24, 0.245)));
        form = max(form, puff(p, vec2(0.27, -0.055), vec2(0.18, 0.155 + variant * 0.05)));
        float gradient = smoothstep(-0.28, 0.20, p.y - p.x * 0.09);
        gl_FragColor = vec4(mix(shade, tint, gradient), form * opacity * mix(0.77, 1.0, variant));
        #include <colorspace_fragment>
      }
    `,
  });
  const clouds = new InstancedMesh(geometry, material, 22);
  const matrix = new Matrix4();
  const center = new Vector3();
  const origin = new Vector3();
  const localUp = new Vector3(0, 1, 0);
  const size = new Vector3();
  for (let index = 0; index < clouds.count; index++) {
    const angle = index * 2.39996;
    const altitude = 0.09 + 0.7 * random();
    const span = 130 + random() * 20;
    center.set(Math.cos(angle), altitude, Math.sin(angle)).normalize().multiplyScalar(span);
    size.set(34 + random() * 27, 13 + random() * 10, 1);
    matrix.lookAt(origin, center, localUp).scale(size).setPosition(center);
    clouds.setMatrixAt(index, matrix);
  }
  clouds.frustumCulled = false;
  clouds.renderOrder = -10;
  return clouds;
}

function createRain() {
  const random = randomSequence(821);
  const geometry = new BufferGeometry();
  const limit = 260;
  const drops = new Float32Array(limit * 6);
  const ends = new Float32Array(limit * 2);
  for (let index = 0; index < limit; index++) {
    const x = (random() - 0.5) * 28;
    const y = random() * 16;
    const z = (random() - 0.5) * 28;
    drops.set([x, y, z, x, y, z], index * 6);
    ends[index * 2 + 1] = 1;
  }
  geometry.setAttribute("position", new BufferAttribute(drops, 3));
  geometry.setAttribute("tail", new BufferAttribute(ends, 1));
  const material = new ShaderMaterial({
    uniforms: { elapsed: { value: 0 }, strength: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float elapsed, strength;
      attribute float tail;
      varying float opacity;
      void main() {
        float drop = mod(position.y - elapsed * 9.8, 16.0) - 5.0;
        vec3 point = vec3(position.x + drop * 0.12 + tail * 0.1, drop + tail * 0.52, position.z + tail * 0.07);
        float fade = 1.0 - smoothstep(7.0, 18.0, length(position.xz));
        opacity = strength * fade * mix(0.44, 0.02, tail);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float opacity;
      void main() {
        gl_FragColor = vec4(0.57, 0.70, 0.76, opacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const streaks = new LineSegments(geometry, material);
  streaks.frustumCulled = false;
  streaks.renderOrder = 5;
  return streaks;
}

export function createTownSky() {
  const group = new Group();
  group.name = "Town horizon and weather";
  const state: TownAtmosphere = {
    hour: hours.day, period: "Midday", sunDirection: new Vector3(), moonDirection: new Vector3(),
    lightDirection: new Vector3(), lightColor: new Color(), haze: new Color(), ambient: 1.75,
    key: 2.08, darkness: 0, fogNear: 46, fogFar: 203, legacyLighting: "day", weather: "clear",
  };
  const zenith = new Color();
  const uniforms = {
    haze: { value: state.haze }, zenith: { value: zenith },
    sun: { value: state.sunDirection }, moon: { value: state.moonDirection },
    sunColor: { value: new Color() }, warmth: { value: 0 }, daylight: { value: 0 },
    moonlight: { value: 0 }, cover: { value: 0 },
  };
  const dome = new Mesh(new SphereGeometry(180, 32, 18), new ShaderMaterial({
    uniforms, side: BackSide, depthWrite: false, toneMapped: false,
    vertexShader: skyVertex, fragmentShader: skyFragment,
  }));
  dome.frustumCulled = false;
  dome.renderOrder = -100;
  const stars = createStars();
  const clouds = createClouds();
  const rain = createRain();
  group.add(dome, stars, clouds, rain);
  const cloudTint = clouds.material.uniforms.tint.value as Color;
  const cloudShade = clouds.material.uniforms.shade.value as Color;
  let hour = hours.day;
  let cycleSeconds = townDaySeconds;
  let mode: TownClockMode = "day";
  let weather: TownWeather = "clear";
  let profile = { ...weatherProfiles.clear };
  let elapsed = 0;
  let detail: "low" | "medium" | "high" = "medium";
  let ready = false;

  function update(delta: number, cameraPosition: Vector3, reduceMotion: boolean) {
    const target = weatherProfiles[weather];
    if (mode === "auto") hour = circleHour(hour + delta * 24 / cycleSeconds);
    else {
      const diff = circleHour(hours[mode] - hour + 12) - 12;
      hour = circleHour(hour + (reduceMotion || !ready || Math.abs(diff) < 0.006 ? diff : damp(0, diff, 3.65, delta)));
    }
    if (reduceMotion || !ready) profile = { ...target };
    else {
      profile.cover = damp(profile.cover, target.cover, 2.35, delta);
      profile.rain = damp(profile.rain, target.rain, 2.35, delta);
      profile.fog = damp(profile.fog, target.fog, 2.35, delta);
      profile.clouds = damp(profile.clouds, target.clouds, 2.35, delta);
    }
    ready = true;

    sunArc(hour, state.sunDirection);
    sunArc(circleHour(hour + 11.15), state.moonDirection);
    const altitude = state.sunDirection.y;
    const daylight = smooth(-0.18, 0.29, altitude);
    const warm = (1 - smooth(0.08, 0.51, Math.abs(altitude))) * smooth(-0.39, -0.08, altitude);
    const moonVisible = smooth(0.01, 0.20, state.moonDirection.y) * (1 - smooth(-0.16, 0.30, altitude));
    const clouded = profile.cover;
    const moonlitKey = 0.46 + moonVisible * 0.19;
    state.hour = hour;
    state.period = periods.find(([start]) => hour >= start)?.[1] ?? "Midnight";
    state.darkness = 1 - smooth(-0.16, 0.22, altitude);
    state.ambient = mix(0.99, 1.79, daylight) - clouded * 0.11;
    state.key = mix(moonlitKey, 2.24, daylight) * (1 - clouded * 0.49);
    state.lightColor.copy(moonlight).lerp(clearLight, daylight).lerp(warmLight, warm * 0.85);
    state.lightDirection.copy(state.moonDirection).lerp(state.sunDirection, smooth(-0.12, 0.14, altitude));
    state.lightDirection.y = Math.max(0.09, state.lightDirection.y);
    state.lightDirection.normalize();
    state.haze.copy(nightHorizon).lerp(dayHorizon, daylight).lerp(duskHorizon, warm * 0.77).lerp(overcastColor, clouded * daylight * 0.53);
    zenith.copy(nightZenith).lerp(dayZenith, daylight).lerp(duskZenith, warm * 0.77).lerp(overcastColor, clouded * daylight * 0.64);
    state.fogNear = mix(54, 13, profile.fog);
    state.fogFar = mix(236, 105, profile.fog) - state.darkness * 23;
    state.legacyLighting = state.darkness > 0.56 ? "night" : warm > 0.54 ? "evening" : "day";
    state.weather = weather;

    group.position.copy(cameraPosition);
    uniforms.warmth.value = warm;
    uniforms.daylight.value = smooth(-0.04, 0.12, altitude);
    uniforms.moonlight.value = moonVisible;
    uniforms.cover.value = clouded;
    uniforms.sunColor.value.copy(clearLight).lerp(warmLight, warm * 0.68);
    stars.material.uniforms.fade.value = smooth(0.19, 0.99, state.darkness) * (1 - clouded * 0.69);
    stars.visible = stars.material.uniforms.fade.value > 0.018;
    cloudTint.copy(state.haze).lerp(clearLight, 0.25 * daylight);
    cloudShade.copy(zenith).lerp(state.haze, 0.34).multiplyScalar(mix(0.73, 0.94, daylight));
    clouds.material.uniforms.opacity.value = profile.clouds;
    if (!reduceMotion) elapsed += delta;
    clouds.rotation.y = elapsed * 0.0082;
    rain.visible = profile.rain > 0.025 && !reduceMotion && detail !== "low";
    if (rain.visible) {
      rain.material.uniforms.elapsed.value = elapsed;
      rain.material.uniforms.strength.value = profile.rain;
    }
    return state;
  }

  return {
    group,
    update,
    setMode(next: TownClockMode) { mode = next; },
    setDayLength(minutes: number) {
      if (Number.isFinite(minutes)) cycleSeconds = Math.max(15, Math.min(30, Math.round(minutes))) * 60;
    },
    setWeather(next: TownWeather) { weather = next; },
    setQuality(next: typeof detail) {
      detail = next;
      clouds.count = next === "low" ? 11 : next === "medium" ? 17 : 22;
      rain.geometry.setDrawRange(0, next === "high" ? 520 : 320);
    },
    needsFrame() {
      if (mode === "auto") return true;
      const target = weatherProfiles[weather];
      return Math.abs(circleHour(hours[mode] - hour + 12) - 12) > 0.006 ||
        Math.abs(profile.cover - target.cover) > 0.01 || Math.abs(profile.rain - target.rain) > 0.01 ||
        Math.abs(profile.fog - target.fog) > 0.01 || Math.abs(profile.clouds - target.clouds) > 0.01;
    },
    dispose() {
      clouds.dispose();
      for (const node of [dome, clouds, rain, stars]) {
        node.geometry.dispose();
        node.material.dispose();
      }
    },
  };
}
