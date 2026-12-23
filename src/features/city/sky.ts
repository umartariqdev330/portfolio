import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Group,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  FogExp2,
  HemisphereLight,
  MathUtils,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
  type WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { seeded } from "./textures";

export type TimeMode = "auto" | "morning" | "noon" | "sunset" | "night";
export const timeModes: Record<Exclude<TimeMode, "auto">, number> = { morning: 8.6, noon: 13, sunset: 18.35, night: 22.5 };

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!, size);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** Soft sun glow. */
const sunTexture = () =>
  canvasTexture(256, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(255,255,250,1)");
    g.addColorStop(0.12, "rgba(255,250,225,1)");
    g.addColorStop(0.2, "rgba(255,226,170,0.55)");
    g.addColorStop(0.45, "rgba(255,190,120,0.12)");
    g.addColorStop(1, "rgba(255,170,100,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

/** A moon with maria and craters, plus a faint halo. */
const moonTexture = () =>
  canvasTexture(256, (ctx, s) => {
    const c = s / 2, r = s * 0.2;
    const halo = ctx.createRadialGradient(c, c, r, c, c, s / 2);
    halo.addColorStop(0, "rgba(190,210,255,0.35)");
    halo.addColorStop(1, "rgba(190,210,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, s, s);
    const disc = ctx.createRadialGradient(c - r * 0.3, c - r * 0.3, r * 0.1, c, c, r);
    disc.addColorStop(0, "#fbfbf6");
    disc.addColorStop(1, "#cfd2d8");
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();
    const random = seeded(5);
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = `rgba(120,128,145,${0.12 + random() * 0.2})`;
      ctx.beginPath();
      ctx.arc(c + (random() - 0.5) * r * 1.6, c + (random() - 0.5) * r * 1.6, r * (0.06 + random() * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

/** A fluffy cumulus made of overlapping soft puffs. */
const cloudTexture = (seed: number) =>
  canvasTexture(256, (ctx, s) => {
    const random = seeded(seed);
    for (let i = 0; i < 22; i++) {
      const x = s * (0.18 + random() * 0.64);
      const y = s * (0.42 + random() * 0.22) - Math.sin(((x / s) - 0.18) / 0.64 * Math.PI) * s * 0.12;
      const r = s * (0.08 + random() * 0.12);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.6, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });

const smooth = (a: number, b: number, x: number) => {
  const t = MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Physical sky, sun/moon light with shadows, fog, stars and a sky-lit environment map. */
export function createAtmosphere(renderer: WebGLRenderer, scene: Scene) {
  const sky = new Sky();
  sky.scale.setScalar(1600);
  const uniforms = sky.material.uniforms;
  uniforms.turbidity.value = 2.4;
  uniforms.rayleigh.value = 1.9;
  uniforms.mieCoefficient.value = 0.0045;
  uniforms.mieDirectionalG.value = 0.82;

  const sun = new DirectionalLight("#fff4e4", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 420 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.045;
  const hemi = new HemisphereLight("#cfe2ff", "#5d6b4f", 1);
  const fog = new FogExp2("#b9cde0", 0.0021);

  const starGeometry = new BufferGeometry();
  const random = seeded(77);
  const starPositions: number[] = [];
  for (let i = 0; i < 1800; i++) {
    const theta = random() * Math.PI * 2;
    const y = 0.08 + random() * 0.92;
    const r = Math.sqrt(1 - y * y);
    starPositions.push(Math.cos(theta) * r * 900, y * 900, Math.sin(theta) * r * 900);
  }
  starGeometry.setAttribute("position", new Float32BufferAttribute(starPositions, 3));
  const stars = new Points(
    starGeometry,
    new PointsMaterial({ color: "#ffffff", size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }),
  );

  // Sun disc, moon and clouds; they follow the player so they always sit on the horizon dome.
  const celestial = new Group();
  celestial.name = "Sun, moon and clouds";
  const sunSprite = new Sprite(new SpriteMaterial({ map: sunTexture(), color: "#ffffff", fog: false, depthWrite: false, blending: AdditiveBlending, transparent: true }));
  sunSprite.scale.setScalar(150);
  const moonSprite = new Sprite(new SpriteMaterial({ map: moonTexture(), fog: false, depthWrite: false, transparent: true }));
  moonSprite.scale.setScalar(110);
  celestial.add(sunSprite, moonSprite);
  const cloudMaps = [cloudTexture(11), cloudTexture(23), cloudTexture(37), cloudTexture(51)];
  const cloudRandom = seeded(909);
  const clouds = Array.from({ length: 34 }, (_, i) => {
    const material = new SpriteMaterial({ map: cloudMaps[i % cloudMaps.length], fog: false, depthWrite: false, transparent: true, opacity: 0.9 });
    const sprite = new Sprite(material);
    const size = 120 + cloudRandom() * 170;
    sprite.scale.set(size, size * 0.55, 1);
    const angle = cloudRandom() * Math.PI * 2;
    const distance = 120 + cloudRandom() * 620;
    sprite.userData = { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance, y: 150 + cloudRandom() * 110, speed: 0.6 + cloudRandom() * 0.8 };
    celestial.add(sprite);
    return sprite;
  });
  const cloudColor = new Color();
  const center = new Vector3();
  const moonDir = new Vector3();

  scene.add(sky, sun, sun.target, hemi, stars, celestial);
  scene.fog = fog;

  const pmrem = new PMREMGenerator(renderer);
  const envScene = new Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(900);
  envScene.add(envSky);
  let envTarget: WebGLRenderTarget | null = null;
  let envHour = -99;

  const sunDirection = new Vector3();
  const lightDirection = new Vector3();
  const dayFog = new Color("#a8c1d9");
  const duskFog = new Color("#e2b48f");
  const nightFog = new Color("#0b131d");
  const daySky = new Color("#d4e6ff");
  const nightSky = new Color("#30426a");
  const dayGround = new Color("#5d6b4f");
  const nightGround = new Color("#1e2630");
  const warm = new Color("#ffb36b");
  const white = new Color("#fff5e8");
  const moon = new Color("#a9bdff");

  let hour = 16.8;
  let darkness = 0;
  let elevation = 0;
  /** 1 outdoors; lower inside buildings, where the sky only reaches through the glass. */
  let open = 1;

  function apply() {
    // Sun path: rises in the east (+x), sets in the west, peaks at ~64° at 1 pm.
    const dayAngle = ((hour - 6.5) / 12.5) * Math.PI;
    elevation = Math.sin(dayAngle) * 64;
    const azimuth = 100 - ((hour - 6.5) / 12.5) * 200;
    const phi = MathUtils.degToRad(90 - elevation);
    const theta = MathUtils.degToRad(azimuth);
    sunDirection.setFromSphericalCoords(1, phi, theta);
    uniforms.sunPosition.value.copy(sunDirection);
    envSky.material.uniforms.sunPosition.value.copy(sunDirection);
    for (const key of ["turbidity", "rayleigh", "mieCoefficient", "mieDirectionalG"] as const)
      envSky.material.uniforms[key].value = uniforms[key].value;

    const daylight = smooth(-4, 10, elevation);
    const golden = smooth(22, 3, elevation) * smooth(-5, 3, elevation);
    darkness = 1 - smooth(-9, 2, elevation);

    if (elevation > -3) {
      lightDirection.copy(sunDirection);
      sun.color.copy(white).lerp(warm, golden * 0.85);
      sun.intensity = 3.1 * daylight + 0.15;
    } else {
      // Moonlight from the moon, which rides the opposite arc to the sun.
      lightDirection.set(-sunDirection.x, Math.max(0.22, -sunDirection.y), -sunDirection.z).normalize();
      sun.color.copy(moon);
      sun.intensity = 0.85 * darkness;
    }
    hemi.color.copy(nightSky).lerp(daySky, daylight);
    hemi.groundColor.copy(nightGround).lerp(dayGround, daylight);
    hemi.intensity = (0.62 + daylight * 0.5) * (0.3 + open * 0.7);
    fog.color.copy(nightFog).lerp(dayFog, daylight).lerp(duskFog, golden * 0.55);
    fog.density = (0.0011 + darkness * 0.0009) * (0.25 + open * 0.75);
    (stars.material as PointsMaterial).opacity = smooth(0.35, 0.95, darkness) * 0.95;
    scene.environmentIntensity = (0.4 + daylight * 0.68) * (0.32 + open * 0.68);

    // Sun and moon discs.
    sunSprite.position.copy(sunDirection).multiplyScalar(820).add(center);
    sunSprite.material.opacity = smooth(-4, 2, elevation);
    sunSprite.material.color.copy(white).lerp(warm, golden);
    sunSprite.visible = elevation > -5;
    moonDir.set(-sunDirection.x, Math.max(0.12, -sunDirection.y), -sunDirection.z).normalize();
    moonSprite.position.copy(moonDir).multiplyScalar(800).add(center);
    moonSprite.material.opacity = smooth(0.05, 0.6, darkness);
    moonSprite.visible = darkness > 0.04;
    // Clouds: white by day, peach at golden hour, slate blue at night.
    cloudColor.set("#ffffff").lerp(new Color("#ffc59a"), golden * 0.8).lerp(new Color("#3a4560"), darkness * 0.85);
    for (const cloud of clouds) {
      cloud.material.color.copy(cloudColor);
      cloud.material.opacity = 0.92 - darkness * 0.45;
    }

    // The environment map only needs refreshing when the light has moved noticeably.
    if (Math.abs(hour - envHour) > 0.25) {
      envHour = hour;
      const next = pmrem.fromScene(envScene, 0, 1, 2000);
      envTarget?.dispose();
      envTarget = next;
      scene.environment = next.texture;
    }
  }
  apply();

  return {
    sun,
    get darkness() {
      return darkness;
    },
    get hour() {
      return hour;
    },
    get elevation() {
      return elevation;
    },
    setOpen(value: number) {
      open = value;
      apply();
    },
    setHour(next: number) {
      hour = ((next % 24) + 24) % 24;
      apply();
    },
    /** Drift the clouds on a gentle westerly wind. */
    animate(seconds: number) {
      sunSprite.position.copy(sunDirection).multiplyScalar(820).add(center);
      moonSprite.position.copy(moonDir).multiplyScalar(800).add(center);
      for (const cloud of clouds) {
        const data = cloud.userData as { x: number; z: number; y: number; speed: number };
        data.x += data.speed * 2.2 * seconds;
        if (data.x > 760) data.x -= 1520;
        cloud.position.set(center.x + data.x, data.y, center.z + data.z);
        // Fade out towards the edge of the dome.
        const d = Math.hypot(data.x, data.z);
        cloud.material.opacity = Math.min(cloud.material.opacity, Math.max(0, (760 - d) / 160));
      }
    },
    advance(seconds: number, dayMinutes: number) {
      hour = (hour + (seconds * 24) / (dayMinutes * 60)) % 24;
      apply();
    },
    setShadowSize(size: number | null) {
      sun.castShadow = size !== null;
      renderer.shadowMap.enabled = size !== null;
      if (size && sun.shadow.mapSize.x !== size) {
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
        sun.shadow.mapSize.set(size, size);
      }
    },
    /** Keep the shadow frustum centred on the player, snapped to texels to avoid shimmer. */
    follow(x: number, z: number) {
      const step = 140 / sun.shadow.mapSize.x;
      const cx = Math.round(x / step) * step;
      const cz = Math.round(z / step) * step;
      sun.target.position.set(cx, 0, cz);
      sun.position.copy(lightDirection).multiplyScalar(200).add(sun.target.position);
      sun.target.updateMatrixWorld();
      stars.position.set(x, 0, z);
      sky.position.set(x, 0, z);
      center.set(x, 0, z);
    },
    dispose() {
      envTarget?.dispose();
      pmrem.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      envSky.geometry.dispose();
      envSky.material.dispose();
      starGeometry.dispose();
      for (const sprite of [sunSprite, moonSprite]) {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
      cloudMaps.forEach((m) => m.dispose());
      clouds.forEach((c) => c.material.dispose());
      (stars.material as PointsMaterial).dispose();
    },
  };
}
