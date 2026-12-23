import {
  Color,
  HalfFloatType,
  NeutralToneMapping,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type ToneMapping,
  type Scene,
  type WebGLRenderer,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export type RenderQuality = "low" | "medium" | "high";

/**
 * Display-space colour grade applied after tone mapping: a gentle filmic S-curve,
 * a small saturation lift, cool shadows / warm highlights, and a soft vignette.
 */
const gradeShader = {
  name: "CampusGrade",
  uniforms: {
    tDiffuse: { value: null },
    contrast: { value: 1.07 },
    saturation: { value: 1.1 },
    vignette: { value: 0.2 },
    night: { value: 0 },
    shadowTint: { value: new Color("#1d4f63") },
    highlightTint: { value: new Color("#ffcf9a") },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float contrast;
    uniform float saturation;
    uniform float vignette;
    uniform float night;
    uniform vec3 shadowTint;
    uniform vec3 highlightTint;
    varying vec2 vUv;

    void main() {
      vec4 source = texture2D(tDiffuse, vUv);
      vec3 color = source.rgb;
      float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color = mix(vec3(luma), color, saturation);
      color = clamp((color - 0.5) * contrast + 0.5, 0.0, 1.0);
      color = mix(color, color * color * (3.0 - 2.0 * color), 0.16);
      luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color += shadowTint * (1.0 - smoothstep(0.0, 0.55, luma)) * mix(0.045, 0.09, night);
      color += highlightTint * smoothstep(0.6, 1.0, luma) * 0.035;
      vec2 offset = (vUv - 0.5) * vec2(1.0, 1.2);
      float edge = smoothstep(0.9, 0.28, length(offset));
      color *= mix(1.0 - vignette - night * 0.08, 1.0, edge);
      gl_FragColor = vec4(clamp(color, 0.0, 1.0), source.a);
    }
  `,
};

/**
 * Wraps the campus renderer with an HDR post-processing chain.
 * Low quality renders directly (tone mapped per material); medium adds bloom and
 * grading; high adds ground-truth ambient occlusion.
 */
export function createCampusRenderer(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  tone: { mapping: ToneMapping; exposure: number } = { mapping: NeutralToneMapping, exposure: 1.04 },
) {
  renderer.toneMapping = tone.mapping;
  renderer.toneMappingExposure = tone.exposure;

  let composer: EffectComposer | null = null;
  let renderPass: RenderPass | null = null;
  let occlusion: GTAOPass | null = null;
  let bloom: UnrealBloomPass | null = null;
  let grade: ShaderPass | null = null;
  let mode: RenderQuality = "low";
  let width = 1;
  let height = 1;
  let pixelRatio = 1;

  function teardown() {
    composer?.dispose();
    occlusion?.dispose();
    bloom?.dispose();
    grade?.dispose();
    composer = null;
    renderPass = null;
    occlusion = null;
    bloom = null;
    grade = null;
  }

  function build() {
    teardown();
    if (mode === "low") return;
    const target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      samples: mode === "high" ? 4 : 2,
    });
    composer = new EffectComposer(renderer, target);
    renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    if (mode === "high") {
      occlusion = new GTAOPass(scene, camera, width, height);
      occlusion.blendIntensity = 0.82;
      occlusion.updateGtaoMaterial({ radius: 1.35, distanceExponent: 1.4, thickness: 1.6, scale: 1.05, samples: 12 });
      occlusion.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      composer.addPass(occlusion);
    }
    bloom = new UnrealBloomPass(new Vector2(width, height), 0.12, 0.55, 0.97);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    grade = new ShaderPass(gradeShader);
    composer.addPass(grade);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
  }

  return {
    setQuality(next: RenderQuality) {
      if (next === mode && (composer || next === "low")) return;
      mode = next;
      build();
    },
    setSize(nextWidth: number, nextHeight: number, nextPixelRatio: number) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      pixelRatio = nextPixelRatio;
      composer?.setPixelRatio(pixelRatio);
      composer?.setSize(width, height);
    },
    /** darkness: 0 at midday → 1 at midnight. */
    setAtmosphere(darkness: number, interior: boolean) {
      if (bloom) {
        // Daylight keeps bloom to true highlights so white roofs don't glow; night lets lamps and windows bloom.
        bloom.strength = interior ? 0.14 : 0.12 + darkness * 0.7;
        bloom.threshold = interior ? 0.92 : 0.97 - darkness * 0.42;
        bloom.radius = 0.5 + darkness * 0.15;
      }
      if (grade) grade.uniforms.night.value = interior ? 0 : darkness;
    },
    setExposure(value: number) {
      renderer.toneMappingExposure = value;
    },
    render(view: Camera) {
      if (!composer || !renderPass) {
        renderer.render(scene, view);
        return;
      }
      renderPass.camera = view;
      // Ambient occlusion is tuned for the perspective follow camera only.
      if (occlusion) occlusion.enabled = view === camera;
      composer.render();
    },
    dispose: teardown,
  };
}
