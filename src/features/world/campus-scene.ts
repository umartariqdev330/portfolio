import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFShadowMap,
  Raycaster,
  RingGeometry,
  Scene,
  Spherical,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createBuilding } from "./buildings";
import { createCampusEnvironment } from "./environment";
import { locations, type LocationId } from "./locations";
import { setSunShadow } from "./sun-shadow";

export type GraphicsQuality = "auto" | "low" | "medium" | "high";

export type CampusScene = {
  focus: (id: LocationId | null) => void;
  reset: () => void;
  zoom: (direction: 1 | -1) => void;
  setLighting: (night: boolean) => void;
  setQuality: (quality: GraphicsQuality) => void;
  suspend: () => void;
  destroy: () => void;
};

type SceneEvents = {
  select: (id: LocationId) => void;
  position: (id: LocationId, x: number, y: number, visible: boolean, hover: boolean) => void;
  unavailable: () => void;
};

type Pose = { target: Vector3; azimuth: number; polar: number; zoom: number; shift: number };
type Transition = { start: number; duration: number; from: Pose; to: Pose };

const overview: Pose = {
  target: new Vector3(0, 0.05, 0),
  azimuth: 0.57,
  polar: 0.99,
  zoom: 1,
  shift: 0,
};
const bearings: Record<LocationId, number> = {
  about: 0.55,
  projects: 0.44,
  research: 0.45,
  experience: 0.68,
  learning: 0.6,
  skills: 0.41,
  contact: 0.7,
};
const lerp = (from: number, to: number, time: number) => from + (to - from) * time;
const audienceQuality = () => {
  if (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency < 5) return "low";
  return window.matchMedia("(pointer: coarse)").matches ? "medium" : "high";
};

export function mountCampus(
  canvas: HTMLCanvasElement,
  viewport: HTMLElement,
  events: SceneEvents,
): CampusScene {
  const startTime = performance.now();
  if (!window.WebGL2RenderingContext) throw new Error("WebGL 2 is unavailable");
  // Checking the actual canvas avoids Three logging an error on browsers with blocked graphics.
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "default",
  });
  if (!context) throw new Error("WebGL 2 is unavailable");
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-12, 12, 8, -8, 0.25, 110);
  const controls = new OrbitControls(camera, canvas);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 820px)");
  const sun = new DirectionalLight("#fff0d7", 2.1);
  const sky = new HemisphereLight("#fff8ef", "#a0aa89", 2.05);
  const fill = new AmbientLight("#e5eadf", 0.12);
  const campus = createCampusEnvironment();
  const buildings = new Group();
  const windows: MeshStandardMaterial[] = [];
  const anchors = new Map<LocationId, Vector3>();
  const bounds = new Vector2();
  const hoverMaterial = new MeshBasicMaterial({
    color: "#f0cf7b",
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const halo = new Mesh(new RingGeometry(1.55, 1.61, 56), hoverMaterial);
  const pointer = new Vector2();
  const ray = new Raycaster();
  const cameraOffset = new Vector3();
  const target = new Vector3();
  const projected = new Vector3();
  const spherical = new Spherical();
  const pointers = new Set<number>();
  const defaultQuality = audienceQuality();
  let configuredQuality: GraphicsQuality = "auto";
  let appliedQuality: Exclude<GraphicsQuality, "auto"> = defaultQuality;
  let active: LocationId | null = null;
  let hovered: LocationId | null = null;
  let selection: Transition | null = null;
  let inside = true;
  let stopped = false;
  let disposed = false;
  let frame = 0;
  let lastPaint = 0;
  let sampleStart = 0;
  let sampleFrames = 0;
  let ambientPaused = false;
  let elapsed = 0;
  let firstPaint = true;
  let shift = 0;
  let track: { id: number; x: number; y: number } | null = null;
  let pendingPointer: { x: number; y: number } | null = null;

  renderer.setClearAlpha(0);
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.position.set(-6, 13, 8);
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 11,
    bottom: -11,
    near: 0.5,
    far: 36,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00043;
  sun.shadow.normalBias = 0.025;
  sun.shadow.intensity = 0.7;
  scene.add(sun, sky, fill, campus.group, buildings, halo);

  for (const {
    id,
    location: [x, z],
    height,
  } of locations) {
    const building = createBuilding(id);
    building.position.set(x, 0, z);
    building.userData.location = id;
    building.traverse((object) => {
      if (
        object instanceof Mesh &&
        object.userData.campusWindows &&
        object.material instanceof MeshStandardMaterial
      ) {
        windows.push(object.material);
      }
    });
    buildings.add(building);
    anchors.set(id, new Vector3(x, height, z));
  }
  halo.rotation.x = -Math.PI / 2;
  halo.visible = false;

  controls.enablePan = false;
  controls.minZoom = 0.78;
  controls.maxZoom = 2.6;
  controls.minPolarAngle = 0.39;
  controls.maxPolarAngle = 1.26;
  controls.rotateSpeed = 0.5;
  controls.zoomSpeed = 0.56;
  controls.dampingFactor = 0.13;
  controls.enableDamping = !motion.matches;

  function updateFrustum() {
    const aspect = bounds.x / bounds.y;
    if (!aspect) return;
    const halfHeight = Math.max(6.8, (narrow.matches ? 11.95 : 12.0) / aspect);
    const halfWidth = halfHeight * aspect;
    camera.left = -halfWidth + halfWidth * shift;
    camera.right = halfWidth + halfWidth * shift;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }

  function applyPose(pose: Pose) {
    spherical.set(30, pose.polar, pose.azimuth);
    cameraOffset.setFromSpherical(spherical);
    controls.target.copy(pose.target);
    camera.position.copy(pose.target).add(cameraOffset);
    camera.zoom = pose.zoom;
    shift = pose.shift;
    updateFrustum();
  }

  function readPose(): Pose {
    return {
      target: controls.target.clone(),
      polar: controls.getPolarAngle(),
      azimuth: controls.getAzimuthalAngle(),
      zoom: camera.zoom,
      shift,
    };
  }

  function move(pose: Pose, duration = 720) {
    if (motion.matches) {
      selection = null;
      applyPose(pose);
    } else {
      const from = readPose();
      const angle = pose.azimuth - from.azimuth;
      selection = {
        start: performance.now(),
        duration,
        from,
        to: { ...pose, azimuth: from.azimuth + Math.atan2(Math.sin(angle), Math.cos(angle)) },
      };
    }
    request();
  }

  function resize() {
    bounds.set(viewport.clientWidth, viewport.clientHeight);
    if (!bounds.x || !bounds.y) return;
    renderer.setSize(bounds.x, bounds.y, false);
    updateFrustum();
    request();
  }

  function applyQuality(quality: Exclude<GraphicsQuality, "auto">) {
    appliedQuality = quality;
    const pixelRatio = Math.min(
      window.devicePixelRatio,
      { low: 1, medium: 1.35, high: 1.75 }[quality],
    );
    renderer.setPixelRatio(pixelRatio);
    setSunShadow(renderer, sun, quality === "low" ? null : quality === "high" ? 1536 : 768);
    resize();
  }

  function getLocation(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((x - rect.left) / rect.width) * 2 - 1, ((y - rect.top) / rect.height) * -2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(buildings.children, true)[0];
    for (let object: Object3D | null | undefined = hit?.object; object; object = object.parent) {
      if (object.userData.location) return object.userData.location as LocationId;
    }
    return null;
  }

  function markBuildings() {
    for (const [id, anchor] of anchors) {
      projected.copy(anchor).project(camera);
      const x = ((projected.x + 1) * bounds.x) / 2;
      const y = ((1 - projected.y) * bounds.y) / 2;
      const padding = narrow.matches ? 20 : 64;
      const visible =
        (!active || active === id) &&
        x > padding &&
        x < bounds.x - padding &&
        y > 40 &&
        y < bounds.y - 12;
      events.position(id, Math.round(x), Math.round(y), visible, id === hovered);
    }
    const selected = active ?? hovered;
    const anchor = selected ? anchors.get(selected) : undefined;
    halo.visible = Boolean(anchor);
    if (anchor) halo.position.set(anchor.x, 0.035, anchor.z);
  }

  function animate(now: number) {
    frame = 0;
    if (disposed || stopped || !inside || document.hidden || !bounds.x || !bounds.y) return;
    const ambient = !motion.matches && !active && !ambientPaused;
    if (ambient && appliedQuality === "low" && now - lastPaint < 31) {
      request();
      return;
    }

    if (selection) {
      const { from, to, start, duration } = selection;
      const amount = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - amount) ** 3;
      applyPose({
        target: target.copy(from.target).lerp(to.target, eased),
        azimuth: lerp(from.azimuth, to.azimuth, eased),
        polar: lerp(from.polar, to.polar, eased),
        zoom: lerp(from.zoom, to.zoom, eased),
        shift: lerp(from.shift, to.shift, eased),
      });
      if (amount === 1) selection = null;
    }

    controls.update();
    camera.updateMatrixWorld();
    if (pendingPointer) {
      hovered = getLocation(pendingPointer.x, pendingPointer.y);
      canvas.style.cursor = hovered ? "pointer" : "";
      pendingPointer = null;
    }
    if (ambient) {
      elapsed += Math.min((now - lastPaint) / 1000, 0.05);
      campus.animate(elapsed);
    }
    markBuildings();
    try {
      renderer.render(scene, camera);
    } catch {
      stopped = true;
      events.unavailable();
      return;
    }
    if (firstPaint) {
      firstPaint = false;
      performance.measure("campus:first-frame", {
        start: startTime,
        end: performance.now(),
        detail: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
      });
    }
    if (ambient && configuredQuality === "auto" && !selection) {
      if (!sampleStart || now - lastPaint > 1250) {
        sampleStart = now;
        sampleFrames = 0;
      } else {
        sampleFrames++;
        const duration = now - sampleStart;
        if (duration >= 1800) {
          const fps = (sampleFrames * 1000) / duration;
          if (appliedQuality === "low") {
            ambientPaused = fps < 23;
          } else if (fps < 28) {
            applyQuality(appliedQuality === "high" && fps >= 17 ? "medium" : "low");
          }
          sampleStart = now;
          sampleFrames = 0;
        }
      }
    } else {
      sampleStart = 0;
    }
    lastPaint = now;
    if ((ambient && !ambientPaused) || selection) request();
  }

  function request() {
    if (!frame && !disposed && !stopped && inside && !document.hidden)
      frame = requestAnimationFrame(animate);
  }

  function setFocus(id: LocationId | null, reframe = false) {
    if (!reframe && id === active) return;
    active = id;
    const anchor = id && anchors.get(id);
    if (!id || !anchor) {
      move(overview);
      return;
    }
    const mobile = narrow.matches;
    move({
      target: new Vector3(anchor.x, mobile ? 1.15 : 0.95, anchor.z),
      azimuth: bearings[id],
      polar: mobile ? 0.88 : 0.98,
      zoom: mobile ? 2.15 : 1.75,
      shift: mobile ? 0 : 0.31,
    });
  }

  const grab = (event: PointerEvent) => {
    pointers.add(event.pointerId);
    track =
      pointers.size === 1 && event.button === 0
        ? { id: event.pointerId, x: event.clientX, y: event.clientY }
        : null;
  };
  const follow = (event: PointerEvent) => {
    if (track && Math.hypot(event.clientX - track.x, event.clientY - track.y) > 6) track = null;
    if (event.pointerType === "mouse" && !pointers.size) {
      pendingPointer = { x: event.clientX, y: event.clientY };
      request();
    }
  };
  const select = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (track?.id !== event.pointerId) return;
    track = null;
    const id = getLocation(event.clientX, event.clientY);
    if (id) events.select(id);
  };
  const cancelPointer = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    track = null;
  };
  const leave = () => {
    hovered = null;
    pendingPointer = null;
    canvas.style.cursor = "";
    request();
  };
  const interrupt = () => {
    selection = null;
  };
  const reframe = () => {
    if (active) setFocus(active, true);
  };
  const motionChanged = () => {
    controls.enableDamping = !motion.matches;
    if (motion.matches && selection) {
      applyPose(selection.to);
      selection = null;
    }
    request();
  };
  const resizeObserver = new ResizeObserver(resize);
  const presence = new IntersectionObserver(([entry]) => {
    inside = entry.isIntersecting;
    if (inside) request();
  });
  resizeObserver.observe(viewport);
  presence.observe(canvas);
  motion.addEventListener("change", motionChanged);
  narrow.addEventListener("change", reframe);
  document.addEventListener("visibilitychange", request);
  canvas.addEventListener("pointerdown", grab);
  canvas.addEventListener("pointermove", follow);
  canvas.addEventListener("pointerup", select);
  canvas.addEventListener("pointercancel", cancelPointer);
  canvas.addEventListener("pointerleave", leave);
  controls.addEventListener("start", interrupt);
  controls.addEventListener("change", request);
  applyPose(
    motion.matches ? overview : { ...overview, zoom: 0.94, azimuth: overview.azimuth - 0.08 },
  );
  controls.update();
  applyQuality(defaultQuality);
  if (!motion.matches) move(overview, 1050);

  return {
    focus: setFocus,
    reset: () => {
      active = null;
      move(overview);
    },
    zoom: (direction) => {
      const pose = readPose();
      pose.zoom = Math.min(
        controls.maxZoom,
        Math.max(controls.minZoom, pose.zoom * (direction === 1 ? 1.2 : 1 / 1.2)),
      );
      move(pose, 300);
    },
    setLighting: (night) => {
      sun.color.set(night ? "#a6c2ff" : "#fff0d7");
      sun.intensity = night ? 0.65 : 2.1;
      sky.color.set(night ? "#839cb7" : "#fff8ef");
      sky.groundColor.set(night ? "#5c777a" : "#a0aa89");
      sky.intensity = night ? 1.15 : 2.05;
      for (const material of windows) {
        material.emissive = new Color(night ? "#ffc079" : "#608476");
        material.emissiveIntensity = night ? 0.56 : 0.04;
      }
      renderer.shadowMap.needsUpdate = true;
      request();
    },
    setQuality: (quality) => {
      if (configuredQuality === quality) return;
      configuredQuality = quality;
      sampleStart = 0;
      ambientPaused = false;
      applyQuality(quality === "auto" ? defaultQuality : quality);
    },
    suspend: () => {
      stopped = true;
    },
    destroy: () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      presence.disconnect();
      motion.removeEventListener("change", motionChanged);
      narrow.removeEventListener("change", reframe);
      document.removeEventListener("visibilitychange", request);
      canvas.removeEventListener("pointerdown", grab);
      canvas.removeEventListener("pointermove", follow);
      canvas.removeEventListener("pointerup", select);
      canvas.removeEventListener("pointercancel", cancelPointer);
      canvas.removeEventListener("pointerleave", leave);
      controls.dispose();
      const geometries = new Set<BufferGeometry>();
      const materials = new Set<Material>();
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material])
          materials.add(material);
        if (object instanceof InstancedMesh) object.dispose();
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
