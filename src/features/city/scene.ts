import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Group,
  Mesh,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { createAvatar } from "@/features/world/exploration-avatar";
import { angleDelta, cameraClearance, clamp, damp, moveActor, type Actor, type Collider } from "@/features/world/exploration-motion";
import { createCampusRenderer, type RenderQuality } from "@/features/world/exploration-render";
import { createTownSignature } from "@/features/world/town-signature";
import type { LocationId } from "@/features/world/locations";
import { createBuildings } from "./buildings";
import { createGames, type GameHud } from "./games";
import { createGround, FLOOR } from "./ground";
import { insightSpots, inside, landmarks, neuralCore, pool, solids, spawn, world, type GameId } from "./layout";
import { createLife } from "./life";
import { createProps } from "./props";
import { createAtmosphere, timeModes, type TimeMode } from "./sky";
import { setAnisotropy } from "./textures";
import { buildInterior, libraryBooks, type Interactable, type Interior, type InteractKind } from "./interiors";
import type { Activity, Book, Exhibit } from "./interior-kit";
import type { Repo } from "@/lib/github";
import { createVehicles, type DrivableCar } from "./vehicle";
import { createSignals } from "./signals";
import { createBeach, type Seat } from "./beach";
import { createWildlife } from "./wildlife";
import { createTownBicycle } from "@/features/world/town-bicycle";
import { AdditiveBlending, CylinderGeometry, DoubleSide, MeshBasicMaterial, RingGeometry } from "three";
import { beach as beachZone, shoreZ, waterLevel } from "./layout";

export type Prompt =
  | { kind: "door"; id: LocationId; label: string; sub: string }
  | { kind: "car"; id: string; label: string; sub: string }
  | { kind: "sit" | "bike" | "castle"; id: string; label: string; sub: string }
  | { kind: InteractKind; id: string; label: string; sub: string }
  | null;
export type Mode = "outside" | "inside" | "driving" | "observe" | "seated" | "biking";
export type BuildingState = { id: LocationId; name: string; accent: string; level: number; levels: { name: string; label: string }[] };
export type FrameState = {
  mode: Mode;
  building: BuildingState | null;
  car: { name: string; speed: number; boost: boolean } | null;
  x: number;
  z: number;
  heading: number;
  yaw: number;
  hour: number;
  prompt: Prompt;
  game: GameHud | null;
  speed: number;
};
export type CityEvents = {
  frame(state: FrameState): void;
  open(id: LocationId): void;
  insight(index: number): void;
  quality(quality: RenderQuality): void;
  lost(): void;
  exhibit(exhibit: Exhibit, accent: string): void;
  activity(activity: Activity, accent: string): void;
  elevator(): void;
  book(index: number, book: Book): void;
  fade(): void;
  toast(text: string): void;
  /** Story beats: "enter:<id>", "level:<id>:<n>", "exhibit:<id>", "panel:<id>", "drive", "bike", "sit", "beach", "volley". */
  progress(key: string): void;
};
export type CityOptions = {
  quality: RenderQuality;
  collected: readonly number[];
  reducedMotion: boolean;
  cinematic: boolean;
  coarse: boolean;
  /** Step quality down automatically if the first seconds run slowly. */
  adaptive: boolean;
  repos: readonly Repo[];
  books: readonly number[];
};

const KEYS: Record<string, "forward" | "back" | "left" | "right"> = {
  KeyW: "forward", ArrowUp: "forward", KeyS: "back", ArrowDown: "back",
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
};

function labelSprite(title: string, accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.font = "600 52px Inter, 'Segoe UI', system-ui, sans-serif";
  const width = Math.min(620, ctx.measureText(title).width + 110);
  const x = (640 - width) / 2;
  ctx.fillStyle = "rgba(12,18,26,0.78)";
  ctx.beginPath();
  ctx.roundRect(x, 20, width, 88, 44);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x + 46, 64, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4f7fa";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + 74, 66);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(new SpriteMaterial({ map, sizeAttenuation: false, depthWrite: false, transparent: true }));
  sprite.scale.set(0.2, 0.04, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export function createCityScene(container: HTMLElement, events: CityEvents, options: CityOptions) {
  const renderer = new WebGLRenderer({ antialias: options.quality === "low", powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.setAttribute("aria-label", "3D city. Use W A S D to move, drag to look around.");
  container.appendChild(renderer.domElement);
  setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const scene = new Scene();
  const camera = new PerspectiveCamera(55, 1, 0.1, 2200);
  const post = createCampusRenderer(renderer, scene, camera, { mapping: ACESFilmicToneMapping, exposure: 0.5 });
  const atmosphere = createAtmosphere(renderer, scene);

  const ground = createGround();
  const buildings = createBuildings();
  const props = createProps();
  const signals = createSignals();
  const life = createLife(signals, props.seats);
  const games = createGames();
  const beach = createBeach();
  const wildlife = createWildlife();
  const floorAt = (x: number, z: number) => beach.floor(x, z) ?? games.floorAt(x, z);
  const signature = createTownSignature(
    (x, z) => (inside(pool, x, z) ? 0.3 : floorAt(x, z)),
    options.collected,
    { spots: insightSpots, core: neuralCore },
  );
  const vehicles = createVehicles();
  scene.add(ground.group, buildings.group, props.group, life.group, games.group, signature.group, vehicles.group, signals.group, beach.group, wildlife.group);

  // Bicycles you can ride, parked at a few racks.
  const bikes = [
    { x: 5.2, z: 61.5, heading: Math.PI / 2 },
    { x: 5.2, z: 62.7, heading: Math.PI / 2 },
    { x: -60.5, z: 30, heading: 0 },
    { x: 66.8, z: 47, heading: Math.PI },
    { x: -40, z: 76.2, heading: Math.PI / 2 },
  ].map((spot, i) => {
    const model = createTownBicycle();
    model.group.traverse((o) => { if (o instanceof Mesh) o.castShadow = true; });
    scene.add(model.group);
    const state = { ...spot, id: `bike-${i}`, model };
    model.update({ x: spot.x, z: spot.z, y: 0.06, heading: spot.heading });
    return state;
  });
  let bike: (typeof bikes)[number] | null = null;
  // Cars stay on the promenade: the sand slopes into the sea, where a car would float.
  const sandBarrier: Collider = { minX: beachZone.minX, maxX: beachZone.maxX, minZ: shoreZ, maxZ: beachZone.maxZ, height: 9 };

  // Story waypoint: a soft beam of light over the next destination.
  const waypoint = new Group();
  const beamMaterial = new MeshBasicMaterial({ color: "#ffcf7a", transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const beam = new Mesh(new CylinderGeometry(0.9, 1.3, 70, 24, 1, true).translate(0, 35, 0), beamMaterial);
  const ringMaterial = new MeshBasicMaterial({ color: "#ffcf7a", transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false });
  const waypointRing = new Mesh(new RingGeometry(1.4, 1.75, 48).rotateX(-Math.PI / 2), ringMaterial);
  waypointRing.position.y = 0.12;
  waypoint.add(beam, waypointRing);
  waypoint.visible = false;
  scene.add(waypoint);

  const labels = new Group();
  for (const l of landmarks) {
    const sprite = labelSprite(l.name, l.accent);
    sprite.position.set(l.x, l.height + 5, l.z);
    sprite.userData.landmark = l;
    labels.add(sprite);
  }
  scene.add(labels);

  const avatar = createAvatar({ jacket: "#1f3b57", jacketLight: "#2d5277", seams: "#13263a", backpack: true, seed: 11 });
  avatar.group.traverse((object) => {
    if (object instanceof Mesh) object.castShadow = true;
  });
  scene.add(avatar.group);

  // Collision: static solids, filtered to the neighbourhood, plus moving traffic and people.
  const statics: Collider[] = [...solids(), ...props.colliders, ...games.colliders, ...signals.colliders];
  const cameraSolids: Collider[] = [...solids().filter((s) => s.height === undefined || s.height > 3), ...games.cameraSolids];
  let nearby: Collider[] = [];
  let nearbyAt = { x: Infinity, z: Infinity };
  const refreshNearby = (x: number, z: number) => {
    nearbyAt = { x, z };
    nearby = statics.filter((c) => x > c.minX - 30 && x < c.maxX + 30 && z > c.minZ - 30 && z < c.maxZ + 30);
  };

  const player: Actor = { x: spawn.x, z: spawn.z, y: FLOOR, vx: 0, vz: 0, vy: 0, heading: spawn.heading };
  const view = { yaw: spawn.heading, pitch: 0.32, distance: 7.5, targetDistance: 7.5 };
  const keys = { forward: false, back: false, left: false, right: false, sprint: false, walk: false, action: false };
  const touch = { x: 0, y: 0 };
  let jumpQueued = false;
  let paused = false;
  let cinematic = options.cinematic && !options.reducedMotion;
  let blend = cinematic ? 0 : 1;
  let timeMode: TimeMode = "auto";
  let quality = options.quality;
  let prompt: Prompt = null;
  let target: Interactable | DrivableCar | null = null;
  let mode: Mode = "outside";
  let interior: Interior | null = null;
  let level = 0;
  let car: DrivableCar | null = null;
  let observing: { heading: number; pitch: number; x: number; y: number; z: number; back: Mode } | null = null;
  let busy = false;
  let seat: Seat | null = null;
  let spotTarget: { kind: "sit"; seat: Seat } | { kind: "bike"; bike: (typeof bikes)[number] } | { kind: "castle" } | null = null;
  const seatsOutside: Seat[] = [...props.seats.filter((s) => !(s as { taken?: boolean }).taken), ...beach.seats];
  let openness = 1;
  const books = new Set(options.books);
  let lastEmit = 0;
  let clock = 0;
  let frames = 0;
  let frameTime = 0;
  let adaptive = options.adaptive;
  const look = new Vector3();
  const desired = new Vector3();
  const followPosition = new Vector3();
  const followTarget = new Vector3();

  function applyQuality(next: RenderQuality) {
    quality = next;
    post.setQuality(next);
    atmosphere.setShadowSize(next === "low" ? 1024 : next === "medium" ? 2048 : 4096);
    resize();
  }

  function resize() {
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    const ratio = Math.min(window.devicePixelRatio || 1, quality === "high" ? 2 : quality === "medium" ? 1.5 : 1.15);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    post.setSize(width, height, ratio);
    camera.aspect = width / height;
    camera.fov = width < height ? 68 : 55;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  applyQuality(quality);

  // ───── Input ─────
  const typing = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
  function keyDown(event: KeyboardEvent) {
    if (typing(event.target) || paused || event.metaKey || event.ctrlKey) return;
    const key = KEYS[event.code];
    if (key) { keys[key] = true; event.preventDefault(); }
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") keys.sprint = true;
    if (event.code === "KeyC") keys.walk = !keys.walk;
    if (event.code === "Space") { if (!event.repeat) jumpQueued = true; event.preventDefault(); }
    if (event.code === "KeyF") keys.action = true;
    if ((event.code === "KeyE" || event.code === "Enter") && !event.repeat) interact();
    if (event.code === "Escape" && mode === "observe") endObserve();
  }
  function keyUp(event: KeyboardEvent) {
    const key = KEYS[event.code];
    if (key) keys[key] = false;
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") keys.sprint = false;
    if (event.code === "KeyF") keys.action = false;
  }
  function blur() {
    Object.assign(keys, { forward: false, back: false, left: false, right: false, sprint: false, action: false });
  }
  let drag: { id: number; x: number; y: number } | null = null;
  function pointerDown(event: PointerEvent) {
    if (paused) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const scale = event.pointerType === "touch" ? 0.0065 : 0.0042;
    if (observing) {
      observing.heading += (event.clientX - drag.x) * scale * 0.4;
      observing.pitch = clamp(observing.pitch - (event.clientY - drag.y) * scale * 0.4, -0.7, 1.2);
    } else {
      view.yaw += (event.clientX - drag.x) * scale;
      view.pitch = clamp(view.pitch + (event.clientY - drag.y) * scale * 0.8, -0.12, 1.2);
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
  }
  function pointerUp(event: PointerEvent) {
    if (drag?.id === event.pointerId) drag = null;
  }
  function wheel(event: WheelEvent) {
    event.preventDefault();
    view.targetDistance = clamp(view.targetDistance * Math.exp(event.deltaY * 0.0012), 3.2, mode === "inside" ? 8 : mode === "driving" ? 22 : 18);
  }
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", blur);
  renderer.domElement.addEventListener("pointerdown", pointerDown);
  renderer.domElement.addEventListener("pointermove", pointerMove);
  renderer.domElement.addEventListener("pointerup", pointerUp);
  renderer.domElement.addEventListener("pointercancel", pointerUp);
  renderer.domElement.addEventListener("wheel", wheel, { passive: false });
  const lost = (event: Event) => { event.preventDefault(); events.lost(); };
  renderer.domElement.addEventListener("webglcontextlost", lost);

  // ───── Modes: buildings, cars, observation ─────
  const exteriorOf = (name: string) => buildings.group.getObjectByName(name);
  function transition(action: () => void) {
    if (busy) return;
    busy = true;
    events.fade();
    blur();
    window.setTimeout(() => {
      action();
      busy = false;
    }, 260);
  }
  function showLevels() {
    if (!interior) return;
    const current = interior.levels[level];
    (interior.root.children.filter((c) => c.type === "Group") as Group[]).forEach((group, i) => {
      const L = interior!.levels[i];
      if (!L) return;
      // Only the floor you stand on: stacked floors share slab heights, and drawing them all
      // made the floor flicker and let the storeys above and below shade each other.
      group.visible = i === level;
    });
    const exterior = exteriorOf(interior.name);
    if (exterior) exterior.visible = current.exterior;
  }
  function placeOnLevel(x: number, z: number, heading: number) {
    if (!interior) return;
    player.x = x;
    player.z = z;
    player.y = interior.levels[level].y;
    player.vx = player.vz = player.vy = 0;
    player.heading = heading;
    view.yaw = heading;
  }
  function enterBuilding(id: LocationId) {
    transition(() => {
      events.progress(`enter:${id}`);
      interior = buildInterior(id, { repos: options.repos, books: [...books] });
      scene.add(interior.root);
      level = 0;
      mode = "inside";
      showLevels();
      placeOnLevel(interior.entry.x, interior.entry.z, interior.entry.heading);
      view.targetDistance = view.distance = 5.2;
      view.pitch = 0.22;
      for (const sprite of labels.children) if (sprite.userData.landmark.id === id) sprite.visible = false;
    });
  }
  function closeInterior() {
    if (!interior) return null;
    const exit = interior.exit;
    const exterior = exteriorOf(interior.name);
    if (exterior) exterior.visible = true;
    scene.remove(interior.root);
    interior.dispose();
    interior = null;
    mode = "outside";
    view.targetDistance = 7.5;
    return exit;
  }
  function leaveBuilding() {
    transition(() => {
      const exit = closeInterior();
      if (!exit) return;
      player.x = exit.x;
      player.z = exit.z;
      player.y = floorAt(exit.x, exit.z);
      player.vx = player.vz = player.vy = 0;
      player.heading = view.yaw = exit.heading;
      view.pitch = 0.32;
      refreshNearby(player.x, player.z);
    });
  }
  function goToLevel(next: number) {
    if (!interior || next === level || !interior.levels[next]) return;
    transition(() => {
      if (!interior) return;
      const from = interior.levels[level].interactables.find((i) => i.kind === "elevator");
      level = next;
      const to = interior.levels[level].interactables.find((i) => i.kind === "elevator") ?? from;
      events.progress(`level:${interior.id}:${level}`);
      showLevels();
      const facing = interior.entry.heading + Math.PI;
      if (to) {
        // Step out of the elevator into the room, so the camera has space behind you.
        const L = interior.levels[level];
        const out = { x: Math.sin(facing), z: -Math.cos(facing) };
        let step = 2.4;
        const free = (d: number) => {
          const x = to.x + out.x * d, z = to.z + out.z * d;
          return x > L.bounds.minX + 0.6 && x < L.bounds.maxX - 0.6 && z > L.bounds.minZ + 0.6 && z < L.bounds.maxZ - 0.6 &&
            !L.colliders.some((c) => x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4);
        };
        while (step > 0 && !free(step)) step -= 0.4;
        const px = to.x + out.x * Math.max(0, step), pz = to.z + out.z * Math.max(0, step);
        // Turn toward the floor's exhibits so its content is the first thing you see.
        const content = L.interactables.filter((i) => i.kind !== "elevator" && i.kind !== "exit" && i.kind !== "book");
        let look = facing;
        // The nearest exhibit in front of the elevator (not one hidden behind the core).
        const ahead = content.filter((i) => (i.x - px) * out.x + (i.z - pz) * out.z > -1);
        const nearest = (ahead.length ? ahead : content).reduce<(typeof content)[number] | null>((best, i) =>
          !best || Math.hypot(i.x - px, i.z - pz) < Math.hypot(best.x - px, best.z - pz) ? i : best, null);
        if (nearest && Math.hypot(nearest.x - px, nearest.z - pz) > 1.2) look = Math.atan2(nearest.x - px, -(nearest.z - pz));
        placeOnLevel(px, pz, look);
        view.pitch = 0.18;
        view.targetDistance = view.distance = 5.2;
      }
    });
  }
  function enterCar(next: DrivableCar) {
    transition(() => {
      events.progress("drive");
      car = next;
      mode = "driving";
      avatar.group.visible = false;
      view.yaw = car.heading;
      view.pitch = 0.2;
      view.targetDistance = view.distance = 9.5;
      refreshNearby(car.x, car.z);
    });
  }
  const blockedOnFoot = (x: number, z: number) =>
    x < world.minX + 0.5 || x > world.maxX - 0.5 || z < world.minZ + 0.5 || z > world.maxZ - 0.5 ||
    [...nearby, ...vehicles.colliders].some((c) => (c.height ?? 9) > 0.45 && x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4);
  function exitCar(immediate = false) {
    if (!car) return;
    const leave = () => {
      if (!car) return;
      car.speed = 0;
      refreshNearby(car.x, car.z);
      const spot = vehicles.exitPoint(car, blockedOnFoot);
      player.x = spot.x;
      player.z = spot.z;
      player.y = floorAt(spot.x, spot.z);
      player.vx = player.vz = player.vy = 0;
      player.heading = car.heading;
      car = null;
      mode = "outside";
      avatar.group.visible = true;
      view.targetDistance = 7.5;
      view.pitch = 0.32;
    };
    if (immediate) leave();
    else transition(leave);
  }
  function startObserve(item: Interactable) {
    if (!item.look) return;
    // Start just past the window so frames and glass never block the view.
    const reach = 2.7;
    observing = { ...item.look, x: item.x + Math.sin(item.look.heading) * reach, y: player.y + 1.6, z: item.z - Math.cos(item.look.heading) * reach, back: mode };
    mode = "observe";
    avatar.group.visible = false;
  }
  function endObserve() {
    if (!observing) return;
    mode = observing.back;
    observing = null;
    avatar.group.visible = true;
    resize();
  }
  function sitDown(next: Seat) {
    seat = next;
    mode = "seated";
    player.x = next.x;
    player.z = next.z;
    player.y = next.y - 0.08;
    player.vx = player.vz = player.vy = 0;
    player.heading = next.heading;
    view.yaw = next.heading;
    events.progress("sit");
  }
  function standUp() {
    if (!seat) return;
    // Step forward off the seat, further if something is in the way.
    const reach = [0.75, 1.1, 1.5].find((d) => !blockedOnFoot(seat!.x + Math.sin(seat!.heading) * d, seat!.z - Math.cos(seat!.heading) * d)) ?? 0.75;
    player.x = seat.x + Math.sin(seat.heading) * reach;
    player.z = seat.z - Math.cos(seat.heading) * reach;
    player.y = floorAt(player.x, player.z);
    seat = null;
    mode = "outside";
  }
  function mount(next: (typeof bikes)[number]) {
    bike = next;
    mode = "biking";
    player.x = next.x;
    player.z = next.z;
    player.heading = next.heading;
    view.yaw = next.heading;
    events.progress("bike");
  }
  function dismount() {
    if (!bike) return;
    bike.x = player.x;
    bike.z = player.z;
    bike.heading = player.heading;
    bike.model.update({ x: bike.x, z: bike.z, y: floorAt(bike.x, bike.z), heading: bike.heading });
    const side = { x: Math.cos(player.heading) * 0.85, z: Math.sin(player.heading) * 0.85 };
    if (!blockedOnFoot(player.x - side.x, player.z - side.z)) { player.x -= side.x; player.z -= side.z; }
    else { player.x += side.x; player.z += side.z; }
    bike = null;
    mode = "outside";
  }
  function interact() {
    if (paused || busy || cinematic) return;
    if (mode === "observe") return endObserve();
    if (mode === "driving") {
      if (car && Math.abs(car.speed) > 4) {
        events.toast("Slow down to get out of the car (Space to brake).");
        return;
      }
      return exitCar();
    }
    if (mode === "seated") return standUp();
    if (mode === "biking") return dismount();
    if (spotTarget && prompt) {
      if (spotTarget.kind === "sit") return sitDown(spotTarget.seat);
      if (spotTarget.kind === "bike") return mount(spotTarget.bike);
      if (spotTarget.kind === "castle") {
        const stage = beach.buildCastle();
        events.toast(stage === 4 ? "Sandcastle complete! A fortress worthy of Sunset Beach." : stage === 0 ? "Splash! Flattened. Time to build a new one." : `Sandcastle: stage ${stage} of 4.`);
        events.progress("beach");
        return;
      }
    }
    if (!prompt) return;
    // Doors carry no target object: the prompt id names the building.
    if (prompt.kind === "door") return enterBuilding(prompt.id as LocationId);
    if (!target) return;
    if (prompt.kind === "car") return enterCar(target as DrivableCar);
    const item = target as Interactable;
    const accent = interior?.accent ?? "#3fd0ee";
    switch (item.kind) {
      case "exit": return leaveBuilding();
      case "elevator": return events.elevator();
      case "panel":
        if (item.panel) { events.progress(`panel:${item.panel}`); events.open(item.panel); }
        return;
      case "exhibit":
        if (item.exhibit) { events.progress(`exhibit:${item.exhibit.id}`); events.exhibit(item.exhibit, accent); }
        return;
      case "activity": return item.activity && events.activity(item.activity, accent);
      case "observe": return startObserve(item);
      case "book":
        if (item.book === undefined || books.has(item.book)) return;
        books.add(item.book);
        if (item.object) item.object.visible = false;
        events.book(item.book, libraryBooks[item.book]);
        return;
    }
  }

  // ───── Frame loop ─────
  let previous = performance.now();
  function frame(now: number) {
    const delta = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    clock += delta;

    // Adaptive quality: if the first seconds run slowly, step down once.
    if (adaptive && clock > 1.5) {
      frames++;
      frameTime += delta;
      if (frames >= 150) {
        adaptive = false;
        const average = frameTime / frames;
        if (average > 0.03 && quality !== "low") {
          const next = quality === "high" ? "medium" : "low";
          applyQuality(next);
          events.quality(next);
        }
      }
    }

    if (timeMode === "auto") atmosphere.advance(delta, 40);
    atmosphere.animate(delta);
    const openTarget = mode === "inside" && interior && !interior.levels[level].open ? 0 : 1;
    if (openTarget !== openness) {
      openness = openTarget;
      atmosphere.setOpen(openness);
    }

    // Movement.
    const forward = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0) - touch.y;
    const strafe = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + touch.x;
    const free = !paused && !cinematic && !busy;
    const moving = free && (Math.abs(forward) > 0.05 || Math.abs(strafe) > 0.05);
    if (mode === "observe" && moving) endObserve();
    const magnitude = Math.min(1, Math.hypot(forward, strafe));
    const speed = keys.walk ? 2.4 : keys.sprint ? (mode === "inside" ? 6.4 : 8.2) : mode === "inside" ? 4.2 : 5.2;
    const focus = car ?? player;
    if (Math.hypot(focus.x - nearbyAt.x, focus.z - nearbyAt.z) > 8) refreshNearby(focus.x, focus.z);
    const clear = (c: Collider, p: { x: number; z: number }, gap: number) => {
      const dx = p.x - clamp(p.x, c.minX, c.maxX);
      const dz = p.z - clamp(p.z, c.minZ, c.maxZ);
      return dx * dx + dz * dz > gap; // never trap anyone inside something that moved into them
    };
    let pace = 0;
    let impact = 0;
    if (mode === "driving" && car) {
      const others = [...life.colliders, ...vehicles.cars.filter((c) => c !== car).map((c) => c.collider)].filter((c) => clear(c, car!, 1.6));
      impact = vehicles.drive(car, { throttle: free ? forward : 0, steer: free ? strafe : 0, boost: keys.sprint, brake: jumpQueued || keys.action }, delta, [...nearby, ...others, sandBarrier]);
      jumpQueued = false;
      player.x = car.x;
      player.z = car.z;
      player.y = FLOOR;
      player.heading = car.heading;
      pace = Math.abs(car.speed);
    } else if (mode === "inside" && interior) {
      const L = interior.levels[level];
      const grounded = player.vy === 0 && player.y <= L.y + 0.001;
      if (jumpQueued && grounded && free) player.vy = 5.2;
      jumpQueued = false;
      pace = moveActor(
        player,
        { forward: moving ? forward : 0, strafe: moving ? strafe : 0, run: true, speed: speed * Math.max(0.35, magnitude) },
        view.yaw,
        delta,
        { minX: L.bounds.minX - 1, maxX: L.bounds.maxX + 1, minZ: L.bounds.minZ - 1, maxZ: L.bounds.maxZ + 1 },
        L.colliders,
        () => L.y,
      );
      interior.update(delta, level, atmosphere.darkness);
      // Walking into the entrance doors takes you back outside.
      if (level === 0 && !busy && Math.hypot(player.x - interior.door.x, player.z - interior.door.z) < 0.72) leaveBuilding();
    } else if (mode === "seated") {
      jumpQueued = false;
      if (moving) standUp();
    } else if (mode === "outside" || mode === "biking") {
      const dynamic = [...life.colliders, ...vehicles.colliders].filter((c) => clear(c, player, 0.12));
      const grounded = player.vy === 0 && player.y <= floorAt(player.x, player.z) + 0.001;
      if (jumpQueued && grounded && free && mode === "outside") player.vy = 6.3;
      jumpQueued = false;
      const wading = floorAt(player.x, player.z) < waterLevel - 0.05;
      const pedal = mode === "biking" ? (keys.sprint ? 11.5 : 8) : speed;
      pace = moveActor(
        player,
        { forward: moving ? forward : 0, strafe: moving ? strafe : 0, run: true, speed: pedal * (wading ? 0.55 : 1) * Math.max(0.35, magnitude) },
        view.yaw,
        delta,
        world,
        [...nearby, ...dynamic],
        floorAt,
      );
    } else {
      jumpQueued = false;
    }
    if (impact > 9) events.fade();
    avatar.group.position.set(player.x, player.y, player.z);
    avatar.group.rotation.y = -player.heading;
    avatar.animate(delta, player.vy !== 0 ? 0 : mode === "driving" ? 0 : pace, false, options.reducedMotion, mode === "seated" ? "seated" : mode === "biking" ? "bike" : "walk");
    if (bike) bike.model.update({ x: player.x, z: player.z, y: player.y, heading: player.heading }, pace, delta);

    // World systems.
    const darkness = atmosphere.darkness;
    atmosphere.follow(player.x, player.z);
    ground.update(clock, darkness);
    buildings.update(delta, darkness);
    props.update(darkness, camera.position.x, camera.position.z);
    post.setExposure(0.5 + darkness * 0.22);
    vehicles.update(darkness);
    signals.update(delta, darkness);
    life.update(delta, mode === "inside" ? [] : [car ?? player, ...vehicles.cars.filter((c) => c !== car)], darkness, false);
    const onFoot = mode === "outside";
    wildlife.update(delta, player, darkness);
    const shore = beach.update(delta, player, onFoot && keys.action && !paused, moving, clock, false);
    if (shore.shell !== null) {
      events.toast(shore.shellsFound === beach.shellCount ? `All ${beach.shellCount} seashells found! You are officially a beachcomber.` : `Seashell ${shore.shellsFound} of ${beach.shellCount} found.`);
      events.progress("beach");
    }
    const gameHud = onFoot ? games.update(delta, { ...player, grounded: player.vy === 0 && player.y <= floorAt(player.x, player.z) + 0.001 }, keys.action && !paused, false) : (games.update(delta, { ...player, x: 9999, z: 9999, grounded: true }, false, false), null);
    const hud = gameHud ?? (onFoot ? shore.hud : null);
    if (shore.hud && keys.action) events.progress("volley");
    const roaming = onFoot || mode === "biking";
    const found = signature.update(delta, roaming ? player : { ...player, x: 9999, z: 9999 }, darkness, false, roaming && !paused && !cinematic);
    if (found !== null) events.insight(found);
    post.setAtmosphere(darkness, false);
    if (waypoint.visible) {
      beamMaterial.opacity = 0.14 + Math.sin(clock * 2.4) * 0.06;
      waypointRing.scale.setScalar(1 + (clock % 1.6) * 0.35);
      ringMaterial.opacity = 0.7 * (1 - (clock % 1.6) / 1.6);
    }

    // Prompt: the nearest thing within reach.
    prompt = null;
    target = null;
    if (mode === "outside" && !hud) {
      let best = 3.6;
      for (const l of landmarks) {
        const d = Math.hypot(player.x - l.door.x, player.z - l.door.z);
        if (d < best) { best = d; prompt = { kind: "door", id: l.id, label: `Enter ${l.name}`, sub: l.tagline }; target = null; }
      }
      const near = vehicles.nearest(player, 3.7);
      if (near && Math.hypot(player.x - near.x, player.z - near.z) < best) {
        best = Math.hypot(player.x - near.x, player.z - near.z);
        prompt = { kind: "car", id: near.id, label: `Drive the ${near.name}`, sub: "Get in" };
        target = near;
      }
      spotTarget = null;
      for (const b of bikes) {
        const d = Math.hypot(player.x - b.x, player.z - b.z);
        if (d < 1.9 && d < best) { best = d; prompt = { kind: "bike", id: b.id, label: "Ride the bicycle", sub: "Bike share" }; target = null; spotTarget = { kind: "bike", bike: b }; }
      }
      for (const s of seatsOutside) {
        const d = Math.hypot(player.x - s.x, player.z - s.z);
        if (d < 1.3 && d < best) {
          best = d;
          const lounger = beach.seats.includes(s);
          prompt = { kind: "sit", id: `seat-${s.x.toFixed(1)}-${s.z.toFixed(1)}`, label: lounger ? "Relax on the sun lounger" : "Sit on the bench", sub: lounger ? "Sunset Beach" : "Take a break" };
          target = null;
          spotTarget = { kind: "sit", seat: s };
        }
      }
      for (const spot of beach.spots) {
        const d = Math.hypot(player.x - spot.x, player.z - spot.z);
        if (d < spot.radius && d < best) { best = d; prompt = { kind: "castle", id: spot.id, label: spot.label, sub: spot.sub }; target = null; spotTarget = { kind: "castle" }; }
      }
    } else if (mode === "seated") {
      prompt = { kind: "sit", id: "stand", label: "Stand up", sub: "Or just start walking" };
    } else if (mode === "biking") {
      prompt = { kind: "bike", id: "dismount", label: "Get off the bike", sub: keys.sprint ? "Sprinting" : "Shift to pedal faster" };
    } else if (mode === "inside" && interior) {
      let best = Infinity;
      for (const item of interior.levels[level].interactables) {
        if (item.kind === "book" && (item.book === undefined || books.has(item.book))) continue;
        const d = Math.hypot(player.x - item.x, player.z - item.z);
        if (d < item.radius && d < best) {
          best = d;
          target = item;
          prompt = { kind: item.kind, id: item.id, label: item.kind === "book" ? "Pick up the glowing book" : item.label, sub: item.kind === "book" ? `Library hunt · ${books.size}/${libraryBooks.length}` : item.sub ?? "" };
        }
      }
    }

    // Camera: follow with collision, blended from the cinematic orbit at start.
    view.distance = damp(view.distance, view.targetDistance, 8, delta);
    if (mode === "driving" && car && !drag) {
      // Chase camera settles behind the car.
      const behind = angleDelta(view.yaw, car.speed < -0.5 ? car.heading + Math.PI : car.heading);
      view.yaw += behind * (1 - Math.exp(-(Math.abs(car.speed) > 1 ? 3 : 0.6) * delta));
      view.pitch = damp(view.pitch, 0.2, 2, delta);
    } else if (moving && !drag) {
      // Gently swing behind the direction of travel when running forward.
      const behind = angleDelta(view.yaw, player.heading);
      if (forward > 0.3 && Math.abs(behind) < 2.2) view.yaw += behind * (1 - Math.exp(-1.2 * delta));
    }
    const focusY = player.y + (mode === "driving" ? 1.4 : 1.55);
    followTarget.set(player.x, focusY, player.z);
    const horizontal = Math.cos(view.pitch) * view.distance;
    desired.set(
      player.x - Math.sin(view.yaw) * horizontal,
      focusY + Math.sin(view.pitch) * view.distance,
      player.z + Math.cos(view.yaw) * horizontal,
    );
    const L = interior?.levels[level];
    const blockers = mode === "inside" && L ? L.cameraSolids : cameraSolids;
    const clearance = cameraClearance({ x: followTarget.x, y: followTarget.y, z: followTarget.z }, { x: desired.x, y: desired.y, z: desired.z }, blockers);
    followPosition.lerpVectors(followTarget, desired, Math.max(0.12, clearance * 0.96));
    if (mode === "inside" && L) {
      followPosition.y = clamp(followPosition.y, L.y + 0.5, L.open ? L.y + 30 : L.y + L.height - 0.45);
    } else followPosition.y = Math.max(followPosition.y, floorAt(followPosition.x, followPosition.z) + 0.35);

    if (blend < 1) {
      const t = clock * 0.05;
      const orbit = new Vector3(Math.sin(t) * 165, 78, -15 + Math.cos(t) * 165);
      const orbitLook = new Vector3(0, 12, -12);
      if (!cinematic) blend = Math.min(1, blend + delta / 2.2);
      const k = blend * blend * (3 - 2 * blend);
      camera.position.lerpVectors(orbit, followPosition, k);
      look.lerpVectors(orbitLook, followTarget, k);
    } else if (observing) {
      camera.position.set(observing.x, observing.y, observing.z);
      look.set(
        observing.x + Math.sin(observing.heading) * Math.cos(observing.pitch),
        observing.y + Math.sin(observing.pitch),
        observing.z - Math.cos(observing.heading) * Math.cos(observing.pitch),
      );
    } else {
      camera.position.copy(followPosition);
      look.copy(followTarget);
    }
    const fov = observing ? 22 : container.clientWidth < container.clientHeight ? 68 : mode === "driving" ? 58 + Math.min(10, Math.abs(car?.speed ?? 0) * 0.3) : 55;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = damp(camera.fov, fov, 6, delta);
      camera.updateProjectionMatrix();
    }
    camera.lookAt(look);

    // Labels fade in with distance so they guide without cluttering close up.
    for (const sprite of labels.children as Sprite[]) {
      const d = camera.position.distanceTo(sprite.position);
      sprite.material.opacity = mode === "inside" || mode === "observe" ? 0 : clamp((d - 30) / 25, 0, 1);
      sprite.visible = sprite.material.opacity > 0.01;
    }

    post.render(camera);

    const interval = hud?.charge != null || mode === "driving" ? 1 / 30 : 1 / 10;
    if (clock - lastEmit > interval) {
      lastEmit = clock;
      events.frame({
        mode,
        building: interior ? { id: interior.id, name: interior.name, accent: interior.accent, level, levels: interior.levels.map((l) => ({ name: l.name, label: l.label })) } : null,
        car: car ? { name: car.name, speed: Math.abs(car.speed) * 3.6, boost: keys.sprint } : null,
        x: player.x, z: player.z, heading: player.heading, yaw: view.yaw, hour: atmosphere.hour, prompt, game: hud, speed: pace,
      });
    }
  }
  renderer.setAnimationLoop(frame);
  if (process.env.NODE_ENV !== "production") (window as unknown as { __city?: unknown }).__city = { games, player, view, vehicles, statics, life, scene, post, atmosphere, interior: () => interior, state: () => ({ mode, level, car: car?.id, interior: interior?.id, prompt, x: player.x, z: player.z, y: player.y }), interact, goToLevel, enterBuilding };

  return {
    start() {
      cinematic = false;
    },
    setPaused(value: boolean) {
      paused = value;
      if (value) { blur(); touch.x = touch.y = 0; drag = null; }
    },
    setTime(mode: TimeMode) {
      timeMode = mode;
      if (mode !== "auto") atmosphere.setHour(timeModes[mode]);
    },
    setQuality(next: RenderQuality) {
      adaptive = false;
      applyQuality(next);
    },
    setTouch(x: number, y: number) {
      touch.x = x;
      touch.y = y;
    },
    press(button: "jump" | "action" | "interact", down: boolean) {
      if (button === "jump" && down) jumpQueued = true;
      if (button === "action") keys.action = down;
      if (button === "interact" && down) interact();
    },
    goToLevel,
    setWaypoint(point: { x: number; z: number; color: string } | null) {
      waypoint.visible = !!point;
      if (point) {
        waypoint.position.set(point.x, floorAt(point.x, point.z), point.z);
        beamMaterial.color.set(point.color);
        ringMaterial.color.set(point.color);
      }
    },
    leave() {
      if (mode === "observe") endObserve();
      if (mode === "driving") exitCar();
      else if (mode === "inside") leaveBuilding();
    },
    endObserve,
    look(dx: number, dy: number) {
      view.yaw += dx;
      view.pitch = clamp(view.pitch + dy, -0.12, 1.2);
    },
    travel(x: number, z: number, heading: number) {
      if (observing) endObserve();
      if (mode === "seated") standUp();
      if (mode === "biking") dismount();
      if (car) exitCar(true);
      if (interior) closeInterior();
      player.x = x;
      player.z = z;
      player.y = floorAt(x, z);
      player.vx = player.vz = player.vy = 0;
      player.heading = heading;
      view.yaw = heading;
      refreshNearby(x, z);
    },
    collect(indices: readonly number[]) {
      signature.collect(indices);
    },
    zoneOf(x: number, z: number): GameId | null {
      return games.zoneOf(x, z);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      ground.dispose();
      buildings.dispose();
      props.dispose();
      life.dispose();
      games.dispose();
      signature.dispose();
      vehicles.dispose();
      signals.dispose();
      beach.dispose();
      wildlife.dispose();
      beam.geometry.dispose();
      waypointRing.geometry.dispose();
      beamMaterial.dispose();
      ringMaterial.dispose();
      interior?.dispose();
      labels.children.forEach((s) => {
        const m = (s as Sprite).material;
        m.map?.dispose();
        m.dispose();
      });
      post.dispose();
      atmosphere.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export type CityScene = ReturnType<typeof createCityScene>;
