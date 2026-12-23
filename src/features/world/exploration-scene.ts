import {
  AmbientLight,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  OrthographicCamera,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  RingGeometry,
  Scene,
  SkinnedMesh,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { createAvatar } from "./exploration-avatar";
import { createCampusAudio } from "./exploration-audio";
import { findWalkingRoute } from "./exploration-navigation";
import type { CameraPreferences } from "./exploration-preferences";
import { createExplorationOutdoors } from "./exploration-outdoors";
import {
  angleDelta,
  cameraClearance,
  clamp,
  damp,
  moveActor,
  type Actor,
  type Point,
} from "./exploration-motion";
import { locations, type LocationId } from "./locations";
import { getTownDestination, townArrivalHeading, type WorldDestinationId } from "./town-destinations";
import { bicycleRacks, shuttleRoute, shuttleStops } from "./town-map-data";
import { createTownSky, type TownAtmosphere, type TownClockMode, type TownWeather } from "./town-sky";
import { createTownLife } from "./town-life";
import { createTownActivities } from "./town-activities";
import { createTownBicycle } from "./town-bicycle";
import { createTownSignature } from "./town-signature";
import { ridgeTelescope, townStops, type ActivityId, type ActivityInput } from "./town-stops";
import type {
  CampusFilm,
  Lighting,
  PlayerSnapshot,
  RouteUpdate,
  Station,
  StationRegistry,
  WorldPrompt,
  WorldClock,
  WorldTransport,
} from "./exploration-types";
import type { createInterior } from "./exploration-interiors";
import type { GraphicsQuality } from "./campus-scene";
import { setSunShadow } from "./sun-shadow";
import { createCampusRenderer } from "./exploration-render";

type Interior = ReturnType<typeof createInterior>;
type Events = {
  ready(): void;
  failed(): void;
  room(id: LocationId | null): void;
  prompt(prompt: WorldPrompt | null): void;
  player(snapshot: PlayerSnapshot): void;
  content(station: Station, location: LocationId): void;
  transition(active: boolean): void;
  route(update: RouteUpdate): void;
  arrival(active: boolean): void;
  film(active: CampusFilm | null): void;
  clock(state: WorldClock): void;
  transport(mode: WorldTransport): void;
  activity(id: ActivityId): void;
  feedback(text: string, duration: number): void;
  insight(index: number): void;
};

export type ExplorationScene = {
  setKey(code: string, pressed: boolean): void;
  move(strafe: number, forward: number): void;
  setRun(run: boolean): void;
  interact(): void;
  pause(paused: boolean): void;
  travel(id: WorldDestinationId): void;
  navigate(id: WorldDestinationId): void;
  cancelRoute(): void;
  playFilm(film: CampusFilm): void;
  stopFilm(): boolean;
  configure(preferences: CameraPreferences): void;
  sound(enabled: boolean, volume: number): boolean;
  mark(id: WorldDestinationId | null): void;
  reset(): void;
  overview(active: boolean): void;
  lighting(lighting: TownClockMode): void;
  dayLength(minutes: number): void;
  weather(weather: TownWeather): void;
  playActivity(id: ActivityId, input: ActivityInput): void;
  photo(active: boolean): void;
  capture(): Promise<Blob | null>;
  quality(quality: GraphicsQuality): void;
  insights(collected: readonly number[]): void;
  destroy(): void;
};

const ms = () => performance.now();
const pressed = (keys: Set<string>, ...codes: string[]) => codes.some((code) => keys.has(code));
type WalkingRoute = {
  goal: Point;
  points: Point[];
  next: number;
  blocked: number;
  retried: boolean;
};

function disposeObject(root: Group) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      if ("map" in material && material.map) textures.add(material.map as Texture);
    }
    if ("isInstancedMesh" in object && "dispose" in object && typeof object.dispose === "function")
      object.dispose();
    if (object instanceof SkinnedMesh) object.skeleton.dispose();
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}

export function mountExploration(
  canvas: HTMLCanvasElement,
  stations: StationRegistry,
  events: Events,
  preferences: CameraPreferences,
  skipIntro: boolean,
): ExplorationScene {
  const started = ms();
  const context = canvas.getContext("webgl2", {
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!context) throw new Error("WebGL 2 is unavailable");
  const renderer = new WebGLRenderer({ canvas, context, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(51, 1, 0.06, 430);
  const mapCamera = new OrthographicCamera(-105, 105, 105, -105, 1, 480);
  const post = createCampusRenderer(renderer, scene, camera);
  const outdoor = createExplorationOutdoors();
  const avatar = createAvatar();
  const audio = createCampusAudio();
  const environment = createTownSky();
  const activities = createTownActivities(outdoor.groundHeight);
  outdoor.colliders.push(...activities.colliders.map((collider) => ({ ...collider, height: collider.height ?? 3 })));
  const outdoorCameraColliders = [...outdoor.colliders, ...outdoor.cameraColliders];
  const life = createTownLife(outdoor.groundHeight, shuttleRoute, outdoor.colliders);
  const bicycle = createTownBicycle();
  const signature = createTownSignature(outdoor.groundHeight, []);
  outdoor.group.add(activities.group, life.group, bicycle.group, signature.group);
  const routeMarker = new Mesh(
    new RingGeometry(0.31, 0.39, 32),
    new MeshBasicMaterial({
      color: "#826233",
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
    }),
  );
  routeMarker.rotation.x = -Math.PI / 2;
  routeMarker.visible = false;
  const outdoorLights = new Group();
  const sky = new HemisphereLight("#fff4de", "#a8ae91", 1.78);
  const fill = new AmbientLight("#d8e8db", 0.2);
  const sun = new DirectionalLight("#ffedcf", 2.15);
  const fog = new Fog("#d6e4db", 32, 143);
  const skyColor = new Color("#d6e4db");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(pointer: coarse)");
  const actor: Actor = { ...outdoor.spawn, y: 0, heading: 0, vx: 0, vz: 0, vy: 0 };
  const keys = new Set<string>();
  const target = new Vector3();
  const desired = new Vector3();
  const lookAt = new Vector3();
  const filmPosition = new Vector3();
  const filmFocus = new Vector3();
  const cameraAnchor = new Vector3();
  const groundRay = new Raycaster();
  const cursor = new Vector2();
  const hitNormal = new Vector3();
  const pointer = new Map<number, { x: number; y: number }>();
  const floor = () => 0;
  let analogX = 0;
  let analogY = 0;
  let run = false;
  let yaw = 0;
  let pitch = 0.22;
  let desiredYaw = 0;
  let desiredPitch = pitch;
  let lateralMove: { side: number; yaw: number } | null = null;
  let click: { id: number; x: number; y: number } | null = null;
  let walking: WalkingRoute | null = null;
  let zoom = 0;
  let cameraRange = 0;
  let faceNorth = true;
  let current: LocationId | null = null;
  let interior: Interior | null = null;
  let interiorModule: Promise<typeof import("./exploration-interiors")> | null = null;
  let destination: WorldDestinationId | null = null;
  let transition = 0;
  let timeout = 0;
  let door: { group: Group; opening: number } | null = null;
  let interactUntil = 0;
  let prompt: WorldPrompt | null = null;
  let paused = false;
  let focusPaused = false;
  let isOverview = false;
  let initial = true;
  let revealAt = 0;
  let arriving = !skipIntro && preferences.view === "third" && !preferences.reduceMotion && !motion.matches;
  let film: { type: CampusFilm; started: number } | null = null;
  let disposed = false;
  let contextLost = false;
  let frame = 0;
  let previous = 0;
  let renderTime = 0;
  let snapshotAt = 0;
  let sampleAt = 0;
  let frames = 0;
  let elapsed = 0;
  let ambientDisabled = false;
  let light: Lighting = "day";
  let transport: WorldTransport = "foot";
  let leaveNextStop = false;
  let parkedBicycle = bicycleRacks[0] as Point;
  let resting = false;
  let photoMode = false;
  let photoTilt = 0;
  let opticUntil = 0;
  let opticActive = false;
  let captureFrame: ((blob: Blob | null) => void) | null = null;
  let lastHour = -1;
  let lightingAt = -Infinity;
  let visualState: TownAtmosphere | null = null;
  let profile: GraphicsQuality = "auto";
  let quality: Exclude<GraphicsQuality, "auto"> = "medium";
  let viewWidth = 0;
  let viewHeight = 0;
  const reduceMotion = () => motion.matches || preferences.reduceMotion;

  avatar.group.traverse((object) => {
    if (object instanceof Mesh) object.castShadow = false;
  });
  outdoorLights.add(sun, sun.target, sky, fill);
  scene.add(outdoor.group, outdoorLights, environment.group, avatar.group, routeMarker);
  scene.background = skyColor;
  scene.fog = fog;
  sun.position.set(-42, 58, 24);
  Object.assign(sun.shadow.camera, {
    left: -52,
    right: 52,
    top: 45,
    bottom: -45,
    near: 0.5,
    far: 153,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.08;
  sun.shadow.intensity = 0.58;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  mapCamera.position.set(90, 194, 135);
  mapCamera.lookAt(-3, 0, -11);

  function resetCamera(heading = 0) {
    yaw = desiredYaw = heading;
    pitch = desiredPitch = 0.24;
    faceNorth = true;
    cameraRange = 0;
    cameraAnchor.set(actor.x, actor.y, actor.z);
  }

  function applyAtmosphere(state: TownAtmosphere, now: number) {
    visualState = state;
    skyColor.copy(state.haze);
    fog.color.copy(state.haze);
    fog.near = isOverview ? 325 : state.fogNear;
    fog.far = isOverview ? 520 : state.fogFar;
    sun.color.copy(state.lightColor);
    sun.intensity = state.key;
    sky.intensity = state.ambient;
    if (state.legacyLighting !== light) {
      light = state.legacyLighting;
      outdoor.setLight(light);
    }
    const minute = Math.floor(state.hour * 60 / 4);
    if (minute !== lastHour) {
      lastHour = minute;
      events.clock({ hour: state.hour, period: state.period });
    }
    if (!interior && now - lightingAt > 690) {
      const x = isOverview ? 0 : Math.round(actor.x / 12) * 12;
      const z = isOverview ? -10 : Math.round(actor.z / 12) * 12;
      sun.target.position.set(x, 0, z);
      sun.position.copy(state.lightDirection).multiplyScalar(67).add(sun.target.position);
      renderer.shadowMap.needsUpdate = true;
      lightingAt = now;
    }
  }

  function resize() {
    viewWidth = canvas.clientWidth;
    viewHeight = canvas.clientHeight;
    if (!viewWidth || !viewHeight) return;
    const aspect = viewWidth / viewHeight;
    camera.aspect = aspect;
    camera.fov = aspect < 0.95 ? 58 : 51;
    camera.updateProjectionMatrix();
    const mapHeight = Math.max(93, 108 / aspect);
    mapCamera.top = mapHeight;
    mapCamera.bottom = -mapHeight;
    mapCamera.left = -mapHeight * aspect;
    mapCamera.right = mapHeight * aspect;
    mapCamera.updateProjectionMatrix();
    renderer.setSize(viewWidth, viewHeight, false);
    post.setSize(viewWidth, viewHeight, renderer.getPixelRatio());
    request();
  }

  function setQuality(next: Exclude<GraphicsQuality, "auto">) {
    quality = next;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, { low: 0.75, medium: 1, high: 1.55 }[next]),
    );
    refreshShadows();
    post.setQuality(next);
    environment.setQuality(next);
    resize();
  }

  function refreshShadows() {
    setSunShadow(
      renderer,
      sun,
      interior || quality === "low" ? null : quality === "high" ? 2048 : 1024,
    );
  }

  function changeQuality(next: GraphicsQuality) {
    profile = next;
    sampleAt = 0;
    frames = 0;
    ambientDisabled = false;
    setQuality(
      next === "auto"
        ? coarse.matches || navigator.hardwareConcurrency < 6
          ? "medium"
          : "high"
        : next,
    );
  }

  function loadInteriors() {
    interiorModule ??= import("./exploration-interiors").catch((error) => {
      interiorModule = null;
      throw error;
    });
    return interiorModule;
  }

  function setPrompt(next: WorldPrompt | null) {
    if (prompt?.id === next?.id && prompt?.detail === next?.detail) return;
    prompt = next;
    events.prompt(next);
  }

  function refreshPrompt() {
    if (paused || focusPaused || transition || isOverview) return;
    let nearest = Infinity;
    let selected: WorldPrompt | null = null;
    const consider = (
      id: string,
      action: string,
      label: string,
      point: Point,
      activation: number,
      detail?: string,
    ) => {
      const distance = Math.hypot(point.x - actor.x, point.z - actor.z);
      if (distance <= activation && distance < nearest) {
        nearest = distance;
        selected = { id, action, label, detail };
      }
    };
    if (interior && current) {
      consider("outside", "Leave", "Return to campus", interior.exit, 2.0);
      const available = stations[current];
      for (const position of interior.stations) {
        const station = available.find(({ id }) => id === position.id);
        if (station)
          consider(
            station.id,
            station.guide ? "Talk" : "View",
            station.sign ?? station.title,
            position,
            1.65,
          );
      }
    } else {
      if (transport === "shuttle") {
        setPrompt({ id: "shuttle-exit", action: "Request stop", label: "Campus shuttle", detail: leaveNextStop ? "Getting off at the next stop" : "Exit safely at a station" });
        return;
      }
      if (transport === "bicycle") {
        setPrompt({ id: "bike-exit", action: "Dismount", label: "Campus bicycle" });
        return;
      }
      for (const { id, name, description } of locations) {
        const entrance = outdoor.entrances[id];
        const approach = { x: entrance.approachX, z: entrance.approachZ };
        consider(id, "Enter", name, approach, 2.15, description);
      }
      if (selected && !interiorModule) void loadInteriors().catch(() => {});
      for (const stop of townStops) consider(stop.id, stop.action, stop.label, stop, stop.radius, stop.description);
      for (const stop of shuttleStops) consider(stop.id, "Board", stop.name, stop, 2.4,
        life.shuttle?.stop === stop.node ? "Shuttle at the stop" : "Wait for the shuttle to arrive");
      consider("bicycle-parked", "Ride", "Campus bicycle", parkedBicycle, 2.2, "Use movement controls to ride");
      for (let i = 0; i < bicycleRacks.length; i++) {
        consider(`bicycle-${i}`, "Ride", "Bicycle share", bicycleRacks[i], 2.05, "Pick up a bicycle here");
      }
    }
    setPrompt(selected);
  }

  function stopMovement() {
    keys.clear();
    analogX = analogY = 0;
    actor.vx = actor.vz = 0;
    lateralMove = null;
  }

  function changeTransport(next: WorldTransport) {
    if (transport === next) return;
    if (transport === "bicycle") parkedBicycle = { x: actor.x, z: actor.z };
    transport = next;
    leaveNextStop = false;
    events.transport(next);
    snapshotAt = 0;
    setPrompt(null);
    request();
  }

  function standUp() {
    if (!resting) return;
    resting = false;
    const bench = townStops.find(({ id }) => id === "park");
    if (bench) {
      actor.x = bench.x;
      actor.z = bench.z;
      actor.y = outdoor.groundHeight(bench.x, bench.z);
    }
  }

  function stopOptic() {
    opticUntil = 0;
  }

  function exitShuttle() {
    const stop = shuttleStops.find(({ node }) => node === life.shuttle?.stop);
    if (!stop) {
      leaveNextStop = true;
      events.feedback("The shuttle will let you off at the next stop.", 3.5);
      return;
    }
    changeTransport("foot");
    spawn(stop, actor.heading);
    events.feedback(`Arrived at ${stop.name.toLowerCase()}.`, 3);
  }

  function stopFilm() {
    if (!arriving && !film) return false;
    if (arriving) {
      arriving = false;
      events.arrival(false);
    }
    if (film) {
      film = null;
      events.film(null);
    }
    request();
    return true;
  }

  function stopRoute() {
    if (!walking) return;
    walking = null;
    routeMarker.visible = false;
    snapshotAt = 0;
    events.route({ status: "stopped", points: [] });
  }

  function startRoute(goal: Point, retried = false) {
    stopFilm();
    const points = findWalkingRoute(
      actor,
      goal,
      interior?.bounds ?? outdoor.bounds,
      interior?.colliders ?? outdoor.colliders,
      interior ? floor : outdoor.groundHeight,
    );
    if (!points) {
      walking = null;
      routeMarker.visible = false;
      events.route({ status: "blocked", points: [] });
      return;
    }
    walking = { goal, points, next: 0, blocked: 0, retried };
    routeMarker.position.set(
      goal.x,
      (interior ? 0 : outdoor.groundHeight(goal.x, goal.z)) + 0.09,
      goal.z,
    );
    routeMarker.visible = true;
    events.route({ status: "walking", points: [{ x: actor.x, z: actor.z }, ...points] });
    request();
  }

  function currentWaypoint() {
    if (!walking) return null;
    let waypoint = walking.points[walking.next];
    if (waypoint && Math.hypot(waypoint.x - actor.x, waypoint.z - actor.z) < 0.14) {
      walking.next++;
      waypoint = walking.points[walking.next];
      if (waypoint)
        events.route({
          status: "walking",
          points: [{ x: actor.x, z: actor.z }, ...walking.points.slice(walking.next)],
        });
    }
    if (waypoint) return waypoint;
    walking = null;
    actor.vx = actor.vz = 0;
    routeMarker.visible = false;
    snapshotAt = 0;
    events.route({ status: "arrived", points: [] });
    return null;
  }

  function pickGround(x: number, y: number) {
    if (!preferences.clickToMove || paused || focusPaused || transition || isOverview || photoMode || transport === "shuttle") return;
    standUp();
    stopOptic();
    const rect = canvas.getBoundingClientRect();
    cursor.set(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2);
    groundRay.setFromCamera(cursor, camera);
    const group = interior?.group ?? outdoor.group;
    const hit = groundRay.intersectObject(group, true)[0];
    if (
      !hit?.face ||
      hitNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y < 0.58
    )
      return;
    const point = { x: hit.point.x, z: hit.point.z };
    const height = interior ? 0 : outdoor.groundHeight(point.x, point.z);
    if (Math.abs(hit.point.y - height) > 0.27) return;
    destination = null;
    startRoute(point);
  }

  function destinationPoint(id: WorldDestinationId) {
    const site = locations.find((location) => location.id === id);
    if (!site) return getTownDestination(id);
    const entrance = outdoor.entrances[site.id];
    return { x: entrance.approachX, z: entrance.approachZ };
  }

  function mapRoute(id: WorldDestinationId | null) {
    stopRoute();
    destination = id;
    if (!id) {
      routeMarker.visible = false;
      events.route({ status: "stopped", points: [] });
      return;
    }
    const start = current ? outdoor.entrances[current] : null;
    const from = start ? { x: start.approachX, z: start.approachZ + 0.35 } : actor;
    const target = destinationPoint(id);
    if (!target) return;
    const points = findWalkingRoute(
      from,
      target,
      outdoor.bounds,
      outdoor.colliders,
      outdoor.groundHeight,
    );
    routeMarker.position.set(target.x, outdoor.groundHeight(target.x, target.z) + 0.09, target.z);
    routeMarker.visible = Boolean(points) && !interior;
    events.route({
      status: points ? "marked" : "blocked",
      points: points ? [{ x: from.x, z: from.z }, ...points] : [],
    });
    snapshotAt = 0;
    request();
  }

  function spawn(point: Point, heading = 0) {
    actor.x = point.x;
    actor.z = point.z;
    actor.y = interior ? 0 : outdoor.groundHeight(point.x, point.z);
    actor.heading = heading;
    actor.vy = 0;
    stopMovement();
    resetCamera(heading);
    snapshotAt = 0;
    previous = 0;
  }

  function setRoom(id: LocationId | null, next: Interior | null) {
    if (interior) {
      scene.remove(interior.group);
      interior.dispose();
    }
    current = id;
    interior = next;
    routeMarker.visible = false;
    audio.room(Boolean(next));
    outdoor.group.visible = !next;
    outdoorLights.visible = !next;
    environment.group.visible = !next;
    lightingAt = -Infinity;
    scene.background = next ? new Color("#d6cbb8") : skyColor;
    scene.fog = next ? null : fog;
    refreshShadows();
    if (next) scene.add(next.group);
    events.room(id);
  }

  function beginTransition() {
    stopRoute();
    stopFilm();
    transition = ms();
    interactUntil = transition + 520;
    setPrompt(null);
    stopMovement();
    events.transition(true);
    audio.door();
    request();
  }

  function continueAfterTransition() {
    transition = 0;
    if (door) door.group.rotation.y = 0;
    door = null;
    events.transition(false);
    request();
  }

  function enter(id: LocationId) {
    beginTransition();
    door = { group: outdoor.entrances[id].door, opening: -1 };
    void loadInteriors()
      .then((module) => {
        if (disposed || !transition) return;
        timeout = window.setTimeout(
          () => {
            let next: Interior;
            try {
              next = module.createInterior(
                id,
                stations[id].map((station) => ({
                  ...station,
                  title: station.sign ?? station.title,
                })),
              );
            } catch {
              continueAfterTransition();
              return;
            }
            setRoom(id, next);
            destination = null;
            spawn(next.spawn);
            continueAfterTransition();
          },
          Math.max(0, (reduceMotion() ? 30 : 320) - (ms() - transition)),
        );
      })
      .catch(() => {
        if (!disposed) continueAfterTransition();
      });
  }

  function exitRoom(id: LocationId, after?: () => void) {
    beginTransition();
    timeout = window.setTimeout(
      () => {
        const entrance = outdoor.entrances[id];
        setRoom(null, null);
        spawn({ x: entrance.approachX, z: entrance.approachZ + 0.35 }, yaw);
        interactUntil = ms() + 420;
        continueAfterTransition();
        after?.();
      },
      reduceMotion() ? 30 : 270,
    );
  }

  function interact() {
    if (film && stopFilm()) return;
    if (paused || focusPaused || transition || !prompt || ms() < interactUntil) return;
    const selected = prompt.id;
    if (current) {
      if (selected === "outside") {
        exitRoom(current);
        return;
      }
      const station = stations[current].find(({ id }) => id === selected);
      if (station) {
        const location = current;
        interactUntil = ms() + 520;
        timeout = window.setTimeout(
          () => {
            if (!disposed && current === location) events.content(station, location);
          },
          reduceMotion() ? 0 : 135,
        );
      }
    } else {
      if (resting) {
        standUp();
        return;
      }
      if (selected === "shuttle-exit") {
        exitShuttle();
        return;
      }
      if (selected === "bike-exit") {
        changeTransport("foot");
        stopMovement();
        return;
      }
      if (selected.startsWith("bicycle-")) {
        stopRoute();
        changeTransport("bicycle");
        events.feedback("Bicycle mounted. Steer with the movement controls and press E to dismount.", 4);
        return;
      }
      const station = shuttleStops.find(({ id }) => id === selected);
      if (station) {
        if (life.shuttle?.stop !== station.node) {
          events.feedback("Wait here for the shuttle to pull in.", 3);
          return;
        }
        stopRoute();
        stopMovement();
        changeTransport("shuttle");
        events.feedback("On board. Press E to request a stop.", 3.5);
        return;
      }
      const activity = townStops.find(({ id }) => id === selected);
      if (activity) {
        events.activity(activity.id);
        return;
      }
      const site = locations.find(({ id }) => id === selected);
      if (site) enter(site.id);
    }
  }

  function aim(time: number, now: number) {
    if (!revealAt) revealAt = now;
    const reveal = arriving ? 1 - clamp((now - revealAt) / 2500, 0, 1) : 0;
    if (reduceMotion() || (arriving && !reveal)) stopFilm();
    yaw = damp(yaw, desiredYaw, (lateralMove || walking) && pointer.size === 0 ? 11 : 17, time);
    pitch = damp(pitch, desiredPitch, 15, time);
    const narrow = viewWidth < 700;
    const usingOptic = now < opticUntil && !isOverview && !interior;
    if (usingOptic !== opticActive) {
      opticActive = usingOptic;
      camera.fov = usingOptic ? 28 : narrow ? 58 : 51;
      camera.updateProjectionMatrix();
    }
    if (usingOptic) {
      const { x, z } = ridgeTelescope;
      const base = outdoor.groundHeight(x, z);
      // Start beyond the glass so the low-angle view clears the telescope housing.
      camera.position.set(x - 2.08, base + 1.95, z + .14);
      lookAt.set(x - 48, base - 5.0, z + 24);
      camera.lookAt(lookAt);
      return;
    }
    if (preferences.view === "first" && !isOverview && !photoMode && transport === "foot") {
      camera.position.set(actor.x, actor.y + 1.62, actor.z);
      lookAt.set(
        actor.x + Math.sin(yaw),
        actor.y + 1.62 - Math.tan(pitch - 0.24),
        actor.z - Math.cos(yaw),
      );
      camera.lookAt(lookAt);
      return;
    }
    if (faceNorth || reduceMotion()) {
      cameraAnchor.set(actor.x, actor.y, actor.z);
      faceNorth = false;
    } else {
      cameraAnchor.x = damp(cameraAnchor.x, actor.x, 11, time);
      cameraAnchor.z = damp(cameraAnchor.z, actor.z, 11, time);
      cameraAnchor.y = damp(cameraAnchor.y, actor.y, 10, time);
    }
    const distance = clamp(
      (interior ? (narrow ? 3.25 : 4.3) : narrow ? 4.7 : 6.35) + zoom + (transport === "foot" ? 0 : transport === "bicycle" ? .75 : 3.25),
      1.75,
      interior ? 6.1 : 12,
    );
    const fx = Math.sin(yaw),
      fz = -Math.cos(yaw);
    const solid = interior?.colliders ?? outdoorCameraColliders;
    target.set(actor.x, actor.y + 1.49, actor.z);
    desired.set(
      cameraAnchor.x - fx * distance * Math.cos(pitch),
      cameraAnchor.y + 1.43 + Math.sin(pitch) * distance,
      cameraAnchor.z - fz * distance * Math.cos(pitch),
    );
    const fraction = cameraClearance(target, desired, solid);
    if (!cameraRange || cameraRange > fraction) cameraRange = fraction;
    else cameraRange = damp(cameraRange, fraction, 9, time);
    camera.position.copy(target).lerp(desired, cameraRange);
    lookAt.set(actor.x + fx * 1.75, actor.y + (interior ? 1.49 : 1.5), actor.z + fz * 1.75);
    if (arriving && reveal > 0) {
      const blend = reveal * reveal * (3 - 2 * reveal);
      filmPosition.set(actor.x + (narrow ? 2.1 : 5.4), actor.y + 6.1, actor.z + (narrow ? 10.5 : 9.8));
      filmFocus.set(actor.x - 1.6, actor.y + 1.88, actor.z - 9.3);
      camera.position.lerp(filmPosition, blend);
      lookAt.lerp(filmFocus, blend);
    }
    if (film) {
      const portion = clamp((now - film.started) / 3400, 0, 1);
      if (portion >= 1) stopFilm();
      else if (film.type === "lookout") {
        camera.position.set(-15 + 1.45 * portion, 9.6 - 0.55 * portion, 8.3);
        lookAt.set(-6.2, 3.25, -2.0);
      } else {
        const glide = Math.sin(Math.PI * portion) ** 2;
        const side = film.type === "projects" ? -1 : 1;
        filmPosition.copy(camera.position).add(filmFocus.set(side * 1.28 * glide, 0.78 * glide, 0));
        const clearance = cameraClearance(target, filmPosition, solid);
        camera.position.copy(target).lerp(filmPosition, clearance);
        filmFocus.set(side * 2.35, 2.14, -3.8);
        lookAt.lerp(filmFocus, glide * 0.58);
      }
    }
    if (photoMode) lookAt.y += Math.tan(photoTilt) * Math.max(1.5, camera.position.distanceTo(lookAt));
    camera.lookAt(lookAt);
  }

  function snapshot(speed: number, now: number) {
    if (now - snapshotAt < 85) return;
    snapshotAt = now;
    if (visualState) audio.environment(actor.x, actor.z, yaw, visualState.darkness, visualState.weather);
    const entrance = destination && destinationPoint(destination);
    events.player({
      x: actor.x,
      z: actor.z,
      heading: actor.heading,
      speed,
      distance:
        entrance && !interior
          ? Math.hypot(actor.x - entrance.x, actor.z - entrance.z)
          : null,
    });
  }

  function render(now: number) {
    frame = 0;
    if (disposed || contextLost || document.hidden || !viewWidth || !viewHeight) return;
    const idle = !keys.size && !pointer.size && !analogX && !analogY && !walking && !arriving && !film && !captureFrame && transport === "foot";
    if (previous && now - renderTime < (ambientDisabled && idle ? 62 : quality === "low" ? 28 : 7)) {
      request();
      return;
    }
    const time = previous ? clamp((now - previous) / 1000, 0.001, 0.1) : 1 / 60;
    previous = now;
    const suspended = paused || focusPaused;
    let speed = 0;
    if (!interior && !suspended) {
      life.update(time, actor, quality, visualState?.darkness ?? 0, reduceMotion() || ambientDisabled);
      if (transport === "shuttle" && life.shuttle) {
        const shuttle = life.shuttle;
        const seatOffset = 1.2;
        actor.x = shuttle.x - Math.sin(shuttle.heading) * seatOffset;
        actor.z = shuttle.z + Math.cos(shuttle.heading) * seatOffset;
        actor.y = Math.max(shuttle.y, outdoor.groundHeight(actor.x, actor.z) + .38);
        actor.heading = shuttle.heading;
        desiredYaw = yaw + angleDelta(yaw, shuttle.heading);
        if (leaveNextStop && shuttle.stop !== null) exitShuttle();
      }
    }
    if (!suspended && !transition && !isOverview && !photoMode && transport !== "shuttle" && !resting) {
      const strafe =
        Number(pressed(keys, "KeyD", "ArrowRight")) -
        Number(pressed(keys, "KeyA", "ArrowLeft")) +
        analogX;
      const forward =
        Number(pressed(keys, "KeyW", "ArrowUp")) -
        Number(pressed(keys, "KeyS", "ArrowDown")) +
        analogY;
      const side = Math.abs(strafe) > 0.05 ? Math.sign(strafe) : 0;
      const waypoint = currentWaypoint();
      const navDistance = waypoint ? Math.hypot(waypoint.x - actor.x, waypoint.z - actor.z) : 0;
      const navYaw = waypoint ? Math.atan2(waypoint.x - actor.x, actor.z - waypoint.z) : null;
      // Hold the original movement basis so the following camera cannot steer a held input.
      if (!side) lateralMove = null;
      else if (lateralMove?.side !== side) lateralMove = { side, yaw };
      const startX = actor.x;
      const startZ = actor.z;
      speed = moveActor(
        actor,
        waypoint
          ? { strafe: 0, forward: Math.min(1, navDistance * 2.7), run: false }
          : { strafe, forward, run: run || pressed(keys, "ShiftLeft", "ShiftRight"), speed: transport === "bicycle" ? 8.6 : undefined },
        navYaw ?? lateralMove?.yaw ?? yaw,
        time,
        interior?.bounds ?? outdoor.bounds,
        interior?.colliders ?? outdoor.colliders,
        interior ? floor : outdoor.groundHeight,
      );
      if (
        (walking || (lateralMove && (preferences.view === "third" || transport === "bicycle"))) &&
        speed > 0.08 &&
        pointer.size === 0
      ) {
        const bearing = Math.atan2(actor.x - startX, startZ - actor.z);
        desiredYaw = yaw + angleDelta(yaw, bearing);
      }
      if (walking) {
        walking.blocked = speed < 0.09 ? walking.blocked + time : 0;
        if (walking.blocked > 0.65) {
          if (!walking.retried) startRoute(walking.goal, true);
          else {
            walking = null;
            routeMarker.visible = false;
            snapshotAt = 0;
            events.route({ status: "blocked", points: [] });
          }
        }
      }
      if (!Number.isFinite(actor.x + actor.y + actor.z) || actor.y < -4) {
        stopRoute();
        spawn(interior?.spawn ?? outdoor.spawn);
      }
      audio.step(transport === "foot" ? speed : 0, time);
    }
    if (!suspended && !photoMode && !transition && !isOverview) refreshPrompt();
    if (door)
      door.group.rotation.y =
        (reduceMotion() ? 1 : clamp((now - transition) / 260, 0, 1)) * door.opening * 1.21;
    avatar.group.visible = preferences.view === "third" || isOverview || photoMode || transport !== "foot";
    avatar.group.position.set(actor.x, actor.y, actor.z);
    avatar.group.rotation.y = -actor.heading;
    if (!suspended)
      avatar.animate(time, speed, now < interactUntil && !reduceMotion(), reduceMotion(), resting || transport === "shuttle" ? "seated" : transport === "bicycle" ? "bike" : "walk");
    if (interior && !suspended && !ambientDisabled && !reduceMotion()) interior.animate(time);
    if (!interior) {
      if (!suspended && !reduceMotion()) elapsed += time;
      if (!suspended && !ambientDisabled && !reduceMotion()) outdoor.animate(elapsed);
      const parked = { ...actor, ...parkedBicycle, y: outdoor.groundHeight(parkedBicycle.x, parkedBicycle.z), heading: Math.PI * .51 };
      bicycle.update(transport === "bicycle" ? actor : parked, transport === "bicycle" ? speed : 0, time);
      activities.update(suspended ? 0 : time, actor, reduceMotion());
      const insight = signature.update(suspended ? 0 : time, actor, visualState?.darkness ?? 0, reduceMotion(), !isOverview && !photoMode && !suspended);
      if (insight !== null) events.insight(insight);
    }
    if (!suspended || initial) aim(time, now);
    const viewCamera = isOverview ? mapCamera : camera;
    if (!interior) {
      environment.group.visible = !isOverview;
      const state = environment.update(suspended ? 0 : time, viewCamera.position, reduceMotion() || ambientDisabled);
      applyAtmosphere(state, now);
      outdoor.updateTown(actor.x, actor.z, isOverview ? 22 : quality === "low" ? 30 : quality === "medium" ? 45 : 63, elapsed, state.darkness, suspended || reduceMotion() || ambientDisabled);
    }
    const paint = ms();
    try {
      post.setAtmosphere(interior ? 0 : visualState?.darkness ?? 0, Boolean(interior));
      post.render(viewCamera);
    } catch {
      contextLost = true;
      audio.pause(true);
      events.failed();
      return;
    }
    if (captureFrame) {
      const capture = captureFrame;
      captureFrame = null;
      try { canvas.toBlob(capture, "image/png"); }
      catch { capture(null); }
    }
    renderTime = now;
    if (initial) {
      initial = false;
      performance.measure("exploration:first-frame", {
        start: started,
        end: ms(),
        detail: {
          draws: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          submitMs: ms() - paint,
          textures: renderer.info.memory.textures,
          geometries: renderer.info.memory.geometries,
        },
      });
      events.ready();
      if (arriving) {
        revealAt = ms();
        events.arrival(true);
      }
    }
    snapshot(speed, now);
    if (!suspended && !transition && profile === "auto") {
      if (!sampleAt) sampleAt = now;
      frames++;
      if (now - sampleAt > 2200) {
        const fps = (frames * 1000) / (now - sampleAt);
        if (fps < 25 && quality !== "low")
          setQuality(fps < 16 || quality === "medium" ? "low" : "medium");
        else if (fps < 24 && quality === "low") ambientDisabled = true;
        sampleAt = now;
        frames = 0;
      }
    }
    if (
      transition || captureFrame || (!interior && !suspended) ||
      (!suspended &&
        (!ambientDisabled ||
          keys.size ||
          pointer.size ||
          speed > 0.01 ||
          analogX ||
          analogY ||
          walking ||
          arriving ||
          film ||
          Math.abs(yaw - desiredYaw) + Math.abs(pitch - desiredPitch) > 0.002 ||
          now < interactUntil))
    )
      request();
  }

  function request() {
    if (!frame && !disposed && !contextLost && !document.hidden)
      frame = requestAnimationFrame(render);
  }

  const onDown = (event: PointerEvent) => {
    if (paused || focusPaused || transition || isOverview || event.button !== 0) return;
    const interrupted = stopFilm();
    stopOptic();
    canvas.setPointerCapture(event.pointerId);
    click = !interrupted && pointer.size === 0 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
    pointer.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const onMove = (event: PointerEvent) => {
    const last = pointer.get(event.pointerId);
    if (!last || paused || focusPaused || transition) return;
    if (click && Math.hypot(event.clientX - click.x, event.clientY - click.y) > 6) click = null;
    const second = [...pointer.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (second) {
      const delta =
        Math.hypot(second.x - event.clientX, second.y - event.clientY) -
        Math.hypot(second.x - last.x, second.y - last.y);
      zoom = clamp(zoom - delta * 0.026, -3.2, 5);
    } else {
      const turn = -(event.clientX - last.x) * 0.006 * preferences.sensitivity;
      desiredYaw += turn;
      if (lateralMove) lateralMove.yaw += turn;
      const tilt =
        (event.clientY - last.y) * 0.005 * preferences.sensitivity * (preferences.invertY ? -1 : 1);
      if (photoMode) photoTilt = clamp(photoTilt - tilt, -1.05, 1.2);
      else desiredPitch = clamp(desiredPitch + tilt, -0.12, 0.76);
    }
    pointer.set(event.pointerId, { x: event.clientX, y: event.clientY });
    request();
  };
  const onUp = (event: PointerEvent) => {
    pointer.delete(event.pointerId);
    if (click?.id === event.pointerId) {
      click = null;
      if (event.type === "pointerup") pickGround(event.clientX, event.clientY);
    }
  };
  const wheel = (event: WheelEvent) => {
    if (paused || focusPaused || transition || isOverview) return;
    event.preventDefault();
    stopFilm();
    stopOptic();
    zoom = clamp(zoom + Math.sign(event.deltaY) * 0.48, -3.2, 5);
    request();
  };
  const lost = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    audio.pause(true);
    events.failed();
  };
  const onBlur = () => {
    stopMovement();
    pointer.clear();
    click = null;
  };
  const onVisibility = () => {
    previous = sampleAt = frames = 0;
    audio.pause(document.hidden || paused || focusPaused);
    if (document.hidden) onBlur();
    else request();
  };
  const onFocus = (event: FocusEvent) => {
    const target = event.type === "focusin" ? event.target : event.relatedTarget;
    const blocked =
      target instanceof HTMLElement &&
      Boolean(
        target.closest("input, textarea, select, [contenteditable], dialog, [role='dialog']"),
      );
    if (blocked === focusPaused) return;
    focusPaused = blocked;
    if (blocked) onBlur();
    audio.pause(blocked || paused || document.hidden);
    previous = sampleAt = frames = 0;
    request();
  };
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    canvas.addEventListener(type, onUp);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", onVisibility);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);
  window.addEventListener("blur", onBlur);
  spawn(outdoor.spawn);
  changeQuality("auto");

  return {
    setKey: (code, down) => {
      if (down && !paused && !focusPaused) {
        keys.add(code);
        if (!code.startsWith("Shift")) {
          standUp();
          stopOptic();
          stopFilm();
          stopRoute();
        }
      } else keys.delete(code);
      request();
    },
    move: (strafe, forward) => {
      if (Math.hypot(strafe, forward) > 0.08) {
        standUp();
        stopOptic();
        stopFilm();
        stopRoute();
      }
      analogX = strafe;
      analogY = forward;
      request();
    },
    setRun: (value) => {
      run = value;
    },
    interact,
    pause: (value) => {
      if (value === paused) return;
      paused = value;
      if (value) {
        onBlur();
        stopFilm();
        stopOptic();
      }
      audio.pause(value || focusPaused || document.hidden);
      previous = sampleAt = frames = 0;
      request();
    },
    travel: (id) => {
      if (transition) return;
      stopFilm();
      stopRoute();
      const target = destinationPoint(id);
      if (!target) return;
      changeTransport("foot");
      resting = false;
      photoMode = false;
      if (interior) setRoom(null, null);
      isOverview = false;
      destination = id;
      spawn(target, townArrivalHeading(id, target));
      setPrompt(null);
      routeMarker.visible = false;
      events.route({ status: "arrived", points: [] });
      request();
    },
    navigate: (id) => {
      if (transition) return;
      const start = () => {
        isOverview = false;
        destination = id;
        const target = destinationPoint(id);
        if (!target) return;
        resting = false;
        photoMode = false;
        if (transport === "shuttle") changeTransport("foot");
        startRoute(target);
      };
      if (current && current !== id) exitRoom(current, start);
      else if (current) events.route({ status: "arrived", points: [] });
      else start();
    },
    cancelRoute: () => {
      stopRoute();
      stopMovement();
    },
    mark: mapRoute,
    playFilm: (type) => {
      if (paused || focusPaused || transition || isOverview || reduceMotion() || preferences.view !== "third") return;
      if ((type === "lookout" ? null : type) !== current) return;
      stopFilm();
      stopRoute();
      stopMovement();
      film = { type, started: ms() };
      events.film(type);
      request();
    },
    stopFilm,
    configure: (options) => {
      preferences = options;
      if (reduceMotion() || options.view === "first") stopFilm();
      request();
    },
    sound: audio.configure,
    reset: () => {
      if (!transition) {
        stopRoute();
        stopFilm();
        changeTransport("foot");
        resting = false;
        spawn(interior?.spawn ?? outdoor.spawn);
        setPrompt(null);
        request();
      }
    },
    overview: (active) => {
      if (interior || transition) return;
      isOverview = active;
      if (active) {
        stopRoute();
        stopFilm();
        stopMovement();
        setPrompt(null);
      }
      request();
    },
    lighting: (next) => {
      environment.setMode(next);
      request();
    },
    dayLength: (minutes) => { environment.setDayLength(minutes); request(); },
    weather: (next) => { environment.setWeather(next); request(); },
    playActivity: (id, input) => {
      const site = townStops.find((stop) => stop.id === id);
      if (interior || !site || Math.hypot(actor.x - site.x, actor.z - site.z) > site.radius + .25) return;
      stopMovement();
      const result = activities.start(id, input);
      if (result.seat) {
        spawn(result.seat, result.seat.heading);
        resting = true;
      } else if (result.facing !== undefined) {
        actor.heading = result.facing;
        desiredYaw = yaw + angleDelta(yaw, result.facing);
      }
      if (id === "telescope") opticUntil = ms() + (result.duration ?? 5) * 1000;
      events.feedback(result.message, result.duration ?? 4);
      request();
    },
    photo: (active) => {
      photoMode = active;
      photoTilt = 0;
      if (active) {
        stopMovement();
        stopRoute();
        stopFilm();
        stopOptic();
      }
      request();
    },
    capture: () => new Promise((resolve) => {
      if (disposed || contextLost || document.hidden) { resolve(null); return; }
      captureFrame?.(null);
      captureFrame = resolve;
      request();
    }),
    quality: (next) => {
      if (next !== profile) changeQuality(next);
    },
    insights: (collected) => {
      signature.collect(collected);
      request();
    },
    destroy: () => {
      disposed = true;
      captureFrame?.(null);
      environment.dispose();
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      size.disconnect();
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
        canvas.removeEventListener(type, onUp);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onFocus);
      window.removeEventListener("blur", onBlur);
      interior?.dispose();
      disposeObject(outdoor.group);
      disposeObject(avatar.group);
      sun.shadow.dispose();
      audio.destroy();
      routeMarker.geometry.dispose();
      routeMarker.material.dispose();
      post.dispose();
      signature.dispose();
      renderer.dispose();
    },
  };
}
