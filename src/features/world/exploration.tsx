"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Film,
  Footprints,
  MapPin,
  Maximize,
  Mountain,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { personal } from "@/data/personal";
import { achievements } from "@/data/achievements";
import { experience } from "@/data/experience";
import { research } from "@/data/research";
import { insightFacts } from "./town-insights";
import {
  locations,
  locationFromHash,
  quickSections,
  type LocationId,
} from "./locations";
import type { GraphicsQuality } from "./campus-scene";
import type { ExplorationScene } from "./exploration-scene";
import type { KnowledgeRecord } from "./exploration-knowledge";
import { TownMap } from "./town-map";
import { districtAt, townDistricts, type TownDistrict } from "./town-map-data";
import { getTownDestination, professionalDestinations, townDestinations, type WorldDestinationId } from "./town-destinations";
import { townStops, type ActivityId } from "./town-stops";
import type { TownClockMode, TownWeather } from "./town-sky";
import type { VisitorJourney } from "./exploration-guidebook";
import { CampusPanelContext, type CampusPanelAction } from "./exploration-panel-actions";
import {
  defaults,
  readPreferences,
  tours,
  type CameraPreferences,
  type TourId,
} from "./exploration-preferences";
import type {
  CampusFilm,
  PlayerSnapshot,
  RouteUpdate,
  StationRegistry,
  WorldPrompt,
  WorldClock,
  WorldTransport,
} from "./exploration-types";
import styles from "./exploration.module.css";

type GuidebookView = "journey" | "knowledge" | "passport";
type Overlay = { type: "map" | "settings" | GuidebookView } | { type: "content"; id: string; title: string; location: LocationId }
  | { type: "activity"; id: ActivityId };
type TourProgress = { id: TourId; index: number; stage: "walking" | "paused" | "arrived" };
const guidebookTitles = { journey: "Visitor journeys", knowledge: "Knowledge map", passport: "Campus passport" };
const films = { lookout: "Confluence court", projects: "Inside the AI Innovation Center", research: "Inside the Research Lab" };
const VisitorDirectory = dynamic(() => import("./exploration-guidebook").then((module) => module.VisitorDirectory));
const KnowledgeMap = dynamic(() => import("./exploration-guidebook").then((module) => module.KnowledgeMap));
const CampusPassport = dynamic(() => import("./exploration-guidebook").then((module) => module.CampusPassport));
const TownActivityPanel = dynamic(() => import("./town-activity-panel").then((module) => module.TownActivityPanel));
const preferenceKey = "campus-exploration-preferences";
const arrivalKey = "campus-arrival-seen";
const insightsKey = "town-insights";
const welcomeKey = "campus-welcome";
const progressKey = "campus-visited-places";
const discoveryKey = "campus-discovered-exhibits";
const journeyKey = "campus-visitor-journey";
const stoppedRoute: RouteUpdate = { status: "stopped", points: [] };
const movementKeys = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
]);
const profiles: GraphicsQuality[] = ["auto", "low", "medium", "high"];
const times: readonly TownClockMode[] = ["auto", "day", "sunrise", "golden", "evening", "night"];
const clockLabels: Record<TownClockMode, string> = {
  auto: "Automatic", day: "Day", sunrise: "Sunrise", golden: "Golden hour", evening: "Sunset", night: "Night",
};
const weatherLabels: Record<TownWeather, string> = {
  clear: "Clear", "partly-cloudy": "Partly cloudy", overcast: "Overcast", rain: "Light rain", fog: "Fog",
};

function readSaved(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSaved(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Preferences still apply during the visit. */
  }
}

function loadPreferences() {
  try {
    return readPreferences(JSON.parse(readSaved(preferenceKey) ?? "null"));
  } catch {
    return defaults;
  }
}

export function Exploration({
  stations,
  panels,
  knowledge,
  resume,
  assistant,
}: {
  stations: StationRegistry;
  panels: Record<string, ReactNode>;
  knowledge: KnowledgeRecord[];
  resume: boolean;
  assistant: ReactNode;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [attempt, setAttempt] = useState(0);
  const [room, setRoom] = useState<LocationId | null>(null);
  const [prompt, setPrompt] = useState<WorldPrompt | null>(null);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [destination, setDestination] = useState<WorldDestinationId | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [transition, setTransition] = useState(false);
  const [overview, setOverview] = useState(false);
  const [guide, setGuide] = useState(true);
  const [quality, setQuality] = useState<GraphicsQuality>("auto");
  const [lighting, setLighting] = useState<TownClockMode>("auto");
  const [dayLength, setDayLength] = useState(18);
  const [weather, setWeather] = useState<TownWeather>("clear");
  const [clock, setClock] = useState<WorldClock | null>(null);
  const [transport, setTransport] = useState<WorldTransport>("foot");
  const [district, setDistrict] = useState<TownDistrict>("plaza");
  const [districtsVisited, setDistrictsVisited] = useState<TownDistrict[]>([]);
  const [mapDistrict, setMapDistrict] = useState<TownDistrict | "">("");
  const [mapSearch, setMapSearch] = useState("");
  const [feedback, setFeedback] = useState("");
  const [photoMode, setPhotoMode] = useState(false);
  const [preferences, setPreferences] = useState<CameraPreferences>(defaults);
  const [audioOn, setAudioOn] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [arrival, setArrival] = useState(false);
  const [film, setFilm] = useState<CampusFilm | null>(null);
  const [motionPreference, setMotionPreference] = useState(false);
  const [route, setRoute] = useState<RouteUpdate>(stoppedRoute);
  const [visited, setVisited] = useState<LocationId[]>([]);
  const [discovered, setDiscovered] = useState<string[]>([]);
  const [journey, setJourney] = useState<VisitorJourney | null>(null);
  const [tour, setTour] = useState<TourProgress | null>(null);
  const [mapSection, setMapSection] = useState<"places" | "tours">("places");
  const [running, setRunning] = useState(false);
  const [hasFullscreen, setHasFullscreen] = useState(false);
  const [insights, setInsights] = useState<number[]>([]);
  const [insightCard, setInsightCard] = useState<number | "summary" | null>(null);
  const [welcome, setWelcome] = useState(false);
  const insightsRef = useRef<number[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useRef<HTMLHeadingElement>(null);
  const marker = useRef<SVGGElement>(null);
  const expandedMarker = useRef<SVGGElement>(null);
  const scene = useRef<ExplorationScene | null>(null);
  const stick = useRef<HTMLButtonElement>(null);
  const stickId = useRef<number | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const openOverlay = useRef<Overlay | null>(null);
  const introWasActive = useRef(false);
  const photoRef = useRef(false);
  const roomRef = useRef<LocationId | null>(null);
  const districtRef = useRef<TownDistrict>("plaza");
  const knownDistricts = useRef<TownDistrict[]>([]);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visitedRef = useRef<LocationId[]>([]);
  const discoveredRef = useRef<string[]>([]);
  const tourRef = useRef<TourProgress | null>(null);
  const roomInfo = locations.find(({ id }) => id === room);
  const destinationInfo = locations.find(({ id }) => id === destination) ?? getTownDestination(destination);
  const quickHref = room ? `/portfolio#${quickSections[room]}` : "/portfolio";
  const currentTour = tour && tours[tour.id];
  const currentStop =
    currentTour && tour ? locations.find(({ id }) => id === currentTour.stops[tour.index]) : null;
  const filmHere: CampusFilm | null = room === "projects" || room === "research" ? room : room ? null : "lookout";
  const filmAvailable = Boolean(filmHere && !overview && !transition && !tour && !motionPreference && !preferences.reduceMotion && preferences.view === "third" && transport === "foot");
  const districtName = townDistricts.find(({ id }) => id === district)?.label;
  const search = mapSearch.trim().toLowerCase();
  const mapDestinations = [...professionalDestinations, ...townDestinations].filter(({ name, district }) =>
    (!mapDistrict || district === mapDistrict) && (!search || name.toLowerCase().includes(search)));

  const showFeedback = useCallback((message: string, duration = 4) => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    setFeedback(message);
    feedbackTimer.current = setTimeout(() => setFeedback(""), duration * 1000);
  }, []);

  const changePhoto = useCallback((active: boolean) => {
    photoRef.current = active;
    setPhotoMode(active);
    scene.current?.photo(active);
  }, []);

  const updateTour = useCallback((next: TourProgress | null) => {
    tourRef.current = next;
    setTour(next);
  }, []);

  const recordVisit = useCallback((id: LocationId) => {
    if (visitedRef.current.includes(id)) return;
    const next = [...visitedRef.current, id];
    visitedRef.current = next;
    setVisited(next);
    writeSaved(progressKey, JSON.stringify(next));
  }, []);

  const recordExhibit = useCallback((id: string) => {
    if (discoveredRef.current.includes(id)) return;
    const next = [...discoveredRef.current, id];
    discoveredRef.current = next;
    setDiscovered(next);
    writeSaved(discoveryKey, JSON.stringify(next));
  }, []);

  const show = useCallback((next: Overlay) => {
    if (!openOverlay.current && document.activeElement instanceof HTMLElement) {
      previousFocus.current = document.activeElement;
    }
    scene.current?.pause(true);
    if (photoRef.current) changePhoto(false);
    openOverlay.current = next;
    setOverlay(next);
  }, [changePhoto]);

  const readPlace = useCallback((id: LocationId, exhibit?: string) => {
    if (exhibit === "orientation") {
      show({ type: "journey" });
      return;
    }
    const station = stations[id].find((item) => item.id === (exhibit ?? (id === "contact" ? "contact-terminal" : "")));
    const title = station?.title ?? locations.find((item) => item.id === id)?.name ?? "Portfolio";
    show({ type: "content", id: station?.id ?? id, title, location: id });
  }, [show, stations]);

  const panelAction = useCallback((action: CampusPanelAction) => {
    if (action.location) readPlace(action.location);
    else show({ type: action.view });
  }, [readPlace, show]);

  const close = useCallback((syncHash = true) => {
    if (
      syncHash &&
      (openOverlay.current?.type === "content" || openOverlay.current?.type === "journey" || openOverlay.current?.type === "knowledge" || openOverlay.current?.type === "passport") &&
      (locationFromHash(window.location.hash) || Object.hasOwn(guidebookTitles, window.location.hash.slice(1)))
    ) {
      window.history.pushState(null, "", window.location.pathname + window.location.search);
    }
    dialog.current?.close();
    openOverlay.current = null;
    setOverlay(null);
    scene.current?.pause(false);
    requestAnimationFrame(() => {
      if (
        previousFocus.current &&
        previousFocus.current !== document.body &&
        previousFocus.current.isConnected
      )
        previousFocus.current.focus({ preventScroll: true });
      else canvas.current?.focus({ preventScroll: true });
      previousFocus.current = null;
    });
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setMotionPreference(reduced.matches);
    const sync = () => {
      const item = locations.find(({ id }) => id === locationFromHash(window.location.hash));
      const page = window.location.hash.slice(1) as GuidebookView;
      if (item) readPlace(item.id);
      else if (Object.hasOwn(guidebookTitles, page)) show({ type: page });
      else if (openOverlay.current) close(false);
    };
    const initial = requestAnimationFrame(() => {
      sync();
      updateMotion();
      setHasFullscreen(document.fullscreenEnabled);
      setPreferences(loadPreferences());
      try {
        const saved = readSaved("campus-quality");
        const match = profiles.find((profile) => profile === saved);
        if (match) setQuality(match);
        const savedLight = times.find((time) => time === readSaved("campus-lighting"));
        if (savedLight) setLighting(savedLight);
        const savedLength = Number(readSaved("town-day-length"));
        if ([15, 18, 24, 30].includes(savedLength)) setDayLength(savedLength);
        const savedWeather = (Object.keys(weatherLabels) as TownWeather[]).find((state) => state === readSaved("town-weather"));
        if (savedWeather) setWeather(savedWeather);
        const storedDistricts: unknown = JSON.parse(readSaved("town-visited-districts") ?? "null");
        if (Array.isArray(storedDistricts)) {
          knownDistricts.current = townDistricts.map(({ id }) => id).filter((id) => storedDistricts.includes(id));
          setDistrictsVisited(knownDistricts.current);
        }
        const progress: unknown = JSON.parse(readSaved(progressKey) ?? "null");
        if (Array.isArray(progress)) {
          const knownPlaces = locations.map(({ id }) => id).filter((id) => progress.includes(id));
          visitedRef.current = knownPlaces;
          setVisited(knownPlaces);
        }
        const discovery: unknown = JSON.parse(readSaved(discoveryKey) ?? "null");
        if (Array.isArray(discovery)) {
          const entries = Object.values(stations).flat().map(({ id }) => id).filter((id) => discovery.includes(id));
          discoveredRef.current = entries;
          setDiscovered(entries);
        }
        const storedInsights: unknown = JSON.parse(readSaved(insightsKey) ?? "null");
        if (Array.isArray(storedInsights)) {
          const known = insightFacts.map((_, index) => index).filter((index) => storedInsights.includes(index));
          insightsRef.current = known;
          setInsights(known);
        }
        if (sessionStorage.getItem(welcomeKey) !== "seen") setWelcome(true);
        const purpose = readSaved(journeyKey);
        if (purpose === "recruiter" || purpose === "client" || purpose === "research") setJourney(purpose);
        if (sessionStorage.getItem("exploration-guide") === "hidden") setGuide(false);
      } catch {
        /* Browsing modes that restrict storage still support exploration. */
      }
    });
    const down = (event: KeyboardEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.defaultPrevented ||
        openOverlay.current
      )
        return;
      if (document.querySelector("#chat-panel, #command-list")) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]")
      )
        return;
      if (movementKeys.has(event.code)) {
        if (!scene.current) return;
        event.preventDefault();
        scene.current.setKey(event.code, true);
      } else if (!event.repeat && event.code === "KeyE" && scene.current) {
        event.preventDefault();
        scene.current.interact();
      } else if (!event.repeat && event.code === "KeyM") {
        event.preventDefault();
        show({ type: "map" });
      } else if (!event.repeat && event.code === "KeyR" && scene.current) {
        event.preventDefault();
        scene.current.reset();
      } else if (event.code === "Escape" && !document.fullscreenElement) {
        if (photoRef.current) { changePhoto(false); return; }
        if (scene.current?.stopFilm()) return;
        if (root.current?.dataset.overview === "true") {
          setOverview(false);
          scene.current?.overview(false);
        } else show({ type: "settings" });
      }
    };
    const up = (event: KeyboardEvent) => scene.current?.setKey(event.code, false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    reduced.addEventListener("change", updateMotion);
    return () => {
      cancelAnimationFrame(initial);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
      reduced.removeEventListener("change", updateMotion);
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    };
  }, [changePhoto, close, readPlace, show, stations]);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let cancelled = false;
    const restored = () => {
      setStatus("loading");
      setAudioOn(false);
      setAttempt((count) => count + 1);
    };
    surface.addEventListener("webglcontextrestored", restored);
    import("./exploration-scene")
      .then(({ mountExploration }) => {
        if (cancelled) return;
        const saved = loadPreferences();
        setFilm(null);
        setArrival(false);
        scene.current = mountExploration(
          surface,
          stations,
          {
            ready: () => setStatus("ready"),
            failed: () => setStatus("unavailable"),
            room: (id) => {
              roomRef.current = id;
              setRoom(id);
              if (id) {
                recordVisit(id);
                if (!tourRef.current) setDestination(null);
              }
            },
            prompt: setPrompt,
            player: (snapshot: PlayerSnapshot) => {
              const node = root.current;
              if (node) {
                node.dataset.playerX = snapshot.x.toFixed(2);
                node.dataset.playerZ = snapshot.z.toFixed(2);
                node.dataset.playerHeading = snapshot.heading.toFixed(2);
                node.dataset.playerSpeed = snapshot.speed.toFixed(2);
              }
              const transform = `translate(${snapshot.x} ${snapshot.z}) rotate(${(snapshot.heading * 180) / Math.PI})`;
              marker.current?.setAttribute("transform", transform);
              expandedMarker.current?.setAttribute("transform", transform);
              setDistance(snapshot.distance === null ? null : Math.round(snapshot.distance));
              if (!roomRef.current) {
                const next = districtAt(snapshot);
                if (next !== districtRef.current) {
                  districtRef.current = next;
                  setDistrict(next);
                }
                if (!knownDistricts.current.includes(next)) {
                  const updated = [...knownDistricts.current, next];
                  knownDistricts.current = updated;
                  setDistrictsVisited(updated);
                  writeSaved("town-visited-districts", JSON.stringify(updated));
                }
              }
            },
            content: (station, location) => {
              recordExhibit(station.id);
              readPlace(location, station.id);
            },
            transition: setTransition,
            arrival: (active) => {
              setArrival(active);
              if (active) introWasActive.current = true;
              else if (introWasActive.current) {
                introWasActive.current = false;
                writeSaved(arrivalKey, "yes");
              }
            },
            film: setFilm,
            clock: setClock,
            transport: setTransport,
            activity: (id) => show({ type: "activity", id }),
            feedback: showFeedback,
            insight: (index) => {
              if (insightsRef.current.includes(index)) return;
              const next = [...insightsRef.current, index];
              insightsRef.current = next;
              setInsights(next);
              writeSaved(insightsKey, JSON.stringify(next));
              setInsightCard(index);
            },
            route: (update) => {
              setRoute(update);
              const progress = tourRef.current;
              if (!progress || progress.stage !== "walking") return;
              if (update.status === "arrived") {
                updateTour({ ...progress, stage: "arrived" });
              } else if (update.status === "stopped" || update.status === "blocked") {
                updateTour({ ...progress, stage: "paused" });
              }
            },
          },
          saved,
          saved.skipArrival && readSaved(arrivalKey) === "yes",
        );
        scene.current.pause(Boolean(openOverlay.current));
      })
      .catch(() => {
        if (!cancelled) setStatus("unavailable");
      });
    return () => {
      cancelled = true;
      surface.removeEventListener("webglcontextrestored", restored);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [attempt, readPlace, show, showFeedback, stations, recordExhibit, recordVisit, updateTour]);

  useEffect(() => {
    if (status === "ready") scene.current?.insights(insightsRef.current);
  }, [status]);

  useEffect(() => {
    if (typeof insightCard !== "number") return;
    const timer = setTimeout(() => setInsightCard(null), 11000);
    return () => clearTimeout(timer);
  }, [insightCard]);

  useEffect(() => {
    if (status === "ready") {
      scene.current?.lighting(lighting);
      scene.current?.dayLength(dayLength);
      scene.current?.quality(quality);
      scene.current?.weather(weather);
      writeSaved("campus-lighting", lighting);
      writeSaved("town-day-length", String(dayLength));
      writeSaved("town-weather", weather);
    }
  }, [dayLength, lighting, quality, status, weather]);

  useEffect(() => {
    if (!overlay || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    dialog.current.scrollTop = 0;
    dialogTitle.current?.focus({ preventScroll: true });
  }, [overlay]);

  useEffect(() => {
    if (overlay?.type !== "map" || mapSection !== "places") return;
    if (room) expandedMarker.current?.setAttribute("visibility", "hidden");
    else if (root.current) {
      expandedMarker.current?.removeAttribute("visibility");
      const { playerX, playerZ, playerHeading } = root.current.dataset;
      if (playerX && playerZ)
        expandedMarker.current?.setAttribute(
          "transform",
          `translate(${playerX} ${playerZ}) rotate(${(Number(playerHeading) * 180) / Math.PI})`,
        );
    }
  }, [overlay, room, mapSection]);

  function selectDestination(id: WorldDestinationId) {
    setDestination(id);
    scene.current?.mark(id);
  }

  function selectJourney(id: VisitorJourney | null) {
    setJourney(id);
    writeSaved(journeyKey, id ?? "free");
  }

  function walkTo(id: LocationId) {
    if (status !== "ready" || transition) return;
    updateTour(null);
    setDestination(id);
    close();
    setOverview(false);
    scene.current?.navigate(id);
  }

  function exitTour() {
    updateTour(null);
    setDestination(null);
    scene.current?.mark(null);
  }

  function goToTourStop(id: TourId, index: number) {
    if (status !== "ready" || transition) return;
    const stop = tours[id].stops[index];
    if (!stop) return;
    if (openOverlay.current) close();
    setOverview(false);
    setMapSection("places");
    setDestination(stop);
    updateTour({ id, index, stage: "walking" });
    scene.current?.navigate(stop);
  }

  function toggleTourPause() {
    if (!tour) return;
    if (tour.stage === "paused") goToTourStop(tour.id, tour.index);
    if (tour.stage === "walking") {
      updateTour({ ...tour, stage: "paused" });
      scene.current?.cancelRoute();
    }
  }

  function walk() {
    if (!destination || status !== "ready" || transition) return;
    updateTour(null);
    close();
    setOverview(false);
    scene.current?.navigate(destination);
  }

  function travel() {
    if (!destination || status !== "ready" || transition) return;
    updateTour(null);
    close();
    setOverview(false);
    scene.current?.travel(destination);
  }

  function updatePreferences(next: CameraPreferences) {
    if (overview && next.view !== preferences.view) {
      setOverview(false);
      scene.current?.overview(false);
    }
    setPreferences(next);
    writeSaved(preferenceKey, JSON.stringify(next));
    scene.current?.configure(next);
  }

  function toggleSound() {
    const next = !audioOn;
    const enabled = scene.current?.sound(next, preferences.volume);
    setAudioOn(next && enabled === true);
    setAudioUnavailable(next && enabled !== true);
  }

  function resetPreferences() {
    updatePreferences(defaults);
    setQuality("auto");
    setLighting("auto");
    setDayLength(18);
    setWeather("clear");
    setAudioOn(false);
    setAudioUnavailable(false);
    scene.current?.sound(false, defaults.volume);
    writeSaved("campus-quality", "auto");
  }

  function switchCamera() {
    if (room) {
      show({ type: "map" });
      return;
    }
    setOverview(!overview);
    scene.current?.overview(!overview);
  }

  function hideGuide() {
    setGuide(false);
    try {
      sessionStorage.setItem("exploration-guide", "hidden");
    } catch {
      /* Dismissal still applies to this visit. */
    }
  }

  function dragStick(event: ReactPointerEvent<HTMLButtonElement>) {
    if (stickId.current !== event.pointerId || !stick.current) return;
    const box = stick.current.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const radius = box.width * 0.31;
    const length = Math.max(radius, Math.hypot(x, y));
    stick.current.style.setProperty("--stick-x", `${(radius * x) / length}px`);
    stick.current.style.setProperty("--stick-y", `${(radius * y) / length}px`);
    scene.current?.move(x / length, -y / length);
  }

  function releaseStick() {
    stickId.current = null;
    stick.current?.style.removeProperty("--stick-x");
    stick.current?.style.removeProperty("--stick-y");
    scene.current?.move(0, 0);
  }

  async function savePhoto() {
    const photo = await scene.current?.capture();
    if (!photo) { showFeedback("The browser could not capture this view."); return; }
    const url = URL.createObjectURL(photo);
    const link = document.createElement("a");
    link.href = url;
    link.download = "engineering-town.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const overlayTitle =
    overlay?.type === "content"
      ? overlay.title
      : overlay?.type === "map"
        ? "World map"
        : overlay?.type === "activity" ? (townStops.find(({ id }) => id === overlay.id)?.name ?? "Town activity")
          : overlay?.type && overlay.type !== "settings" ? guidebookTitles[overlay.type] : "World settings";
  const guidebook = overlay && (overlay.type === "journey" || overlay.type === "knowledge" || overlay.type === "passport");

  return (
    <div
      ref={root}
      className={styles.exploration}
      data-campus
      data-exploration
      data-status={status}
      data-room={room ?? "outdoors"}
      data-prompt={prompt?.id}
      data-overview={overview}
      data-lighting={lighting}
      data-weather={weather}
      data-district={district}
      data-transport={transport}
      data-hour={clock?.hour.toFixed(2)}
      data-period={clock?.period}
      data-photo={photoMode}
      data-route-status={route.status}
      data-camera={preferences.view}
      data-reduce-motion={preferences.reduceMotion}
      data-arrival={arrival}
      data-film={film ?? undefined}
    >
      <canvas
        ref={canvas}
        tabIndex={-1}
        className={styles.canvas}
        aria-label="Playable campus. Use WASD or arrow keys to move."
      />
      <div className={styles.atmosphere} aria-hidden />
      <header className={styles.hudHeader}>
        <div className={styles.identity}>
          <span className={styles.monogram}>
            <Image src="/images/brand/mark-light.png" width={24} height={23} alt="" />
          </span>
          <div>
            <h1>{personal.name}</h1>
            <p>{personal.role}</p>
          </div>
        </div>
        <nav className={styles.actions} aria-label="Portfolio shortcuts">
          <Link href={quickHref} prefetch={false} className={styles.quick}>
            <span>Quick Portfolio</span>
            <ArrowUpRight size={16} aria-hidden />
          </Link>
          <Link
            href="/resume"
            prefetch={false}
            className={styles.secondary}
            title="Résumé"
            aria-label="Résumé"
          >
            <Download size={17} aria-hidden />
          </Link>
          <Link
            href="/portfolio#contact"
            prefetch={false}
            className={styles.secondary}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              window.history.pushState(null, "", "#contact");
              readPlace("contact");
            }}
          >
            Contact
          </Link>
          <button className={styles.icon} type="button" title="Visitor journeys" aria-label="Visitor journeys" onClick={() => show({ type: "journey" })}>
            <BookOpen size={17} aria-hidden />
          </button>
          <span className={styles.assistant}>{assistant}</span>
          <button
            className={styles.icon}
            type="button"
            title="World settings"
            aria-label="World settings"
            onClick={() => show({ type: "settings" })}
          >
            <Settings2 size={18} />
          </button>
        </nav>
      </header>

      {status === "ready" && (
        <>
          <button
            className={styles.minimap}
            type="button"
            aria-label="Campus map"
            title="Campus map (M)"
            onClick={() => show({ type: "map" })}
          >
            <span className={styles.mapLabel}>
              <Compass size={14} aria-hidden />{" "}
              <b>{roomInfo ? roomInfo.section : districtName}</b>
              <kbd>M</kbd>
            </span>
            {!room && (
              <TownMap marker={marker} selected={destination} route={route} visited={visited} seen={districtsVisited} />
            )}
            {room && <span className={styles.indoorLabel}>{roomInfo?.name}</span>}
          </button>
          {!overview && !photoMode && (
            <button
              className={styles.huntChip}
              type="button"
              onClick={() => setInsightCard((current) => (current === "summary" ? null : "summary"))}
              aria-label={`Insight Hunt: ${insights.length} of ${insightFacts.length} collected`}
              data-complete={insights.length === insightFacts.length || undefined}
            >
              <Sparkles size={15} aria-hidden />
              <span>Insight Hunt</span>
              <b>{insights.length}/{insightFacts.length}</b>
              <i style={{ "--progress": `${(insights.length / insightFacts.length) * 100}%` } as CSSProperties} aria-hidden />
            </button>
          )}
          {insightCard !== null && !photoMode && (
            <section className={styles.insightCard} aria-live="polite" aria-label={insightCard === "summary" ? "Insight Hunt" : "Insight discovered"}>
              <button type="button" className={styles.insightClose} onClick={() => setInsightCard(null)} aria-label="Close insight">
                <X size={16} />
              </button>
              {insightCard === "summary" ? (
                <>
                  <p className={styles.insightKicker}><Sparkles size={13} aria-hidden /> Insight Hunt</p>
                  <h2>{insights.length === insightFacts.length ? "Campus decoded" : "Find the glowing beams"}</h2>
                  <p>
                    Ten cyan light beams mark insights hidden in every district: the plaza, technology,
                    academic, business, recreation, waterfront and the highlands. Walk into one to learn
                    something about {personal.firstName}&apos;s work.
                  </p>
                  <div className={styles.insightProgress} aria-hidden>
                    <span style={{ width: `${(insights.length / insightFacts.length) * 100}%` }} />
                  </div>
                  {insights.length > 0 && (
                    <ul className={styles.insightList}>
                      {insights.map((index) => (
                        <li key={index}>
                          <button type="button" onClick={() => setInsightCard(index)}>
                            <Check size={13} aria-hidden /> {insightFacts[index].kicker}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {insights.length > 0 && (
                    <button
                      type="button"
                      className={styles.insightReset}
                      onClick={() => {
                        insightsRef.current = [];
                        setInsights([]);
                        writeSaved(insightsKey, "[]");
                        scene.current?.insights([]);
                      }}
                    >
                      <RotateCcw size={13} aria-hidden /> Restart the hunt
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p className={styles.insightKicker}>
                    <Sparkles size={13} aria-hidden /> Insight {insights.indexOf(insightCard) + 1} of {insightFacts.length} · {insightFacts[insightCard].kicker}
                  </p>
                  <h2>{insightFacts[insightCard].title}</h2>
                  <p>{insightFacts[insightCard].body}</p>
                  <div className={styles.insightProgress} aria-hidden>
                    <span style={{ width: `${(insights.length / insightFacts.length) * 100}%` }} />
                  </div>
                  {insights.length === insightFacts.length ? (
                    <div className={styles.insightComplete}>
                      <Trophy size={18} aria-hidden />
                      <div>
                        <strong>Campus decoded — every insight found.</strong>
                        <span>You now know {personal.firstName} better than most interviewers do.</span>
                      </div>
                    </div>
                  ) : null}
                  <div className={styles.insightActions}>
                    {insights.length === insightFacts.length ? (
                      <>
                        <Link href="/resume" prefetch={false} className={styles.insightPrimary}>View résumé <ArrowUpRight size={14} aria-hidden /></Link>
                        <Link href="/portfolio#contact" prefetch={false}>Get in touch</Link>
                      </>
                    ) : insightFacts[insightCard].href ? (
                      <Link href={insightFacts[insightCard].href!} prefetch={false} className={styles.insightPrimary}>
                        {insightFacts[insightCard].cta} <ArrowUpRight size={14} aria-hidden />
                      </Link>
                    ) : null}
                  </div>
                </>
              )}
            </section>
          )}
          {(arrival || film) && !tour && (
            <section className={styles.arrival} aria-label="Campus introduction">
              <Film size={17} aria-hidden />
              <div>
                <p>{film ? "Campus view" : personal.name}</p>
                <h2>{film ? films[film] : "Engineering Campus"}</h2>
              </div>
              <button type="button" onClick={() => scene.current?.stopFilm()} aria-label={film ? "Return to exploration" : "Skip arrival"}>
                {film ? "Return" : "Skip"}
              </button>
            </section>
          )}
          {currentTour && currentStop && tour && (
            <section className={styles.tourStatus} aria-label={currentTour.name}>
              <div className={styles.tourHeading}>
                <Compass size={17} aria-hidden />
                <div>
                  <p>
                    {currentTour.name} · {tour.index + 1}/{currentTour.stops.length}
                  </p>
                  <h2>
                    {tour.stage === "arrived" && <Check size={15} aria-hidden />}
                    {currentStop.name}
                  </h2>
                </div>
                <button type="button" aria-label="Exit tour" title="Exit tour" onClick={exitTour}>
                  <X size={17} />
                </button>
              </div>
              <div className={styles.tourControls}>
                <button
                  type="button"
                  aria-label="Previous stop"
                  title="Previous stop"
                  disabled={tour.index === 0 || transition}
                  onClick={() => goToTourStop(tour.id, tour.index - 1)}
                >
                  <ChevronLeft size={15} />
                </button>
                {tour.stage !== "arrived" && (
                  <button type="button" disabled={transition} onClick={toggleTourPause}>
                    {tour.stage === "paused" ? (
                      <Play size={14} aria-hidden />
                    ) : (
                      <Pause size={14} aria-hidden />
                    )}
                    {tour.stage === "paused" ? "Resume" : "Pause"}
                  </button>
                )}
                {tour.index + 1 < currentTour.stops.length ? (
                  <button
                    type="button"
                    disabled={transition}
                    onClick={() => goToTourStop(tour.id, tour.index + 1)}
                  >
                    {tour.stage === "arrived" ? "Next stop" : "Skip stop"}{" "}
                    <ChevronRight size={15} aria-hidden />
                  </button>
                ) : (
                  <button type="button" onClick={exitTour}>
                    Finish tour <Check size={15} aria-hidden />
                  </button>
                )}
              </div>
              {tour.stage === "arrived" && !room && (
                <p className={styles.tourHint}>Explore this stop or continue the tour.</p>
              )}
            </section>
          )}
          {!tour &&
            !arrival && !film &&
            ((destinationInfo && !room && distance !== null && (distance > 1 || route.status !== "arrived")) ||
              route.status === "walking" ||
              route.status === "blocked") && (
              <div className={styles.destination} role="status">
                {route.status === "walking" ? (
                  <Footprints size={15} aria-hidden />
                ) : (
                  <MapPin size={15} aria-hidden />
                )}
                <span>
                  {route.status === "blocked"
                    ? "No walkable route"
                    : (destinationInfo?.name ?? "Walking to marker")}
                </span>
                {destinationInfo && distance !== null && route.status !== "blocked" && (
                  <small>{distance} m</small>
                )}
                <button
                  type="button"
                  aria-label={route.status === "walking" ? "Cancel walk" : "Clear destination"}
                  onClick={() => {
                    setDestination(null);
                    scene.current?.mark(null);
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            )}
          {prompt && !overview && !film && !feedback && (
            <button
              className={styles.prompt}
              type="button"
              onClick={() => scene.current?.interact()}
            >
              <kbd>E</kbd>
              <span>
                <small>{prompt.action}</small>
                <strong>{prompt.label}</strong>
                {prompt.detail && <span className={styles.promptDetail}>{prompt.detail}</span>}
              </span>
              <ArrowUpRight size={16} aria-hidden />
            </button>
          )}
          {feedback && <p className={styles.townFeedback} role="status">{feedback}</p>}
          {photoMode && <div className={styles.photoTools} aria-label="Photo camera controls">
            <span>Drag to frame · Scroll or pinch to zoom</span>
            <button className={styles.icon} type="button" onClick={savePhoto} aria-label="Download town screenshot"><Download size={17} /></button>
            <button className={styles.icon} type="button" onClick={() => changePhoto(false)} aria-label="Exit photo mode"><X size={17} /></button>
          </div>}
          {guide && !room && !overview && (
            <div className={styles.guide} aria-label="Exploration controls">
              <span className={styles.desktopGuide}>
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> Move <i />
                <kbd>Shift</kbd> Run <i /> Drag to look
              </span>
              <span className={styles.touchGuide}>Use the stick to move. Drag to look.</span>
              <button
                type="button"
                title="Dismiss controls guide"
                aria-label="Dismiss controls guide"
                onClick={hideGuide}
              >
                <X size={14} />
              </button>
            </div>
          )}
          <div className={styles.tools} aria-label="World controls">
            {!overview && transport === "foot" && (
              <button className={styles.icon} type="button" aria-label="Photo mode" title="Photo mode" onClick={() => changePhoto(true)}>
                <Camera size={17} aria-hidden />
              </button>
            )}
            {filmAvailable && (
              <button
                className={styles.icon}
                type="button"
                aria-pressed={film !== null}
                aria-label={filmHere === "lookout" ? "View Confluence court" : `Play ${filmHere ? films[filmHere] : "room"} scene`}
                title={filmHere ? films[filmHere] : undefined}
                onClick={() => {
                  if (film) scene.current?.stopFilm();
                  else if (filmHere) scene.current?.playFilm(filmHere);
                }}
              >
                <Film size={17} aria-hidden />
              </button>
            )}
            <button
              className={styles.icon}
              type="button"
              aria-pressed={overview}
              aria-label={
                overview
                  ? preferences.view === "first"
                    ? "First-person view"
                    : "Third-person view"
                  : "Isometric overview"
              }
              title={overview ? "Return to exploration" : "Isometric overview"}
              onClick={switchCamera}
            >
              <Mountain size={19} />
            </button>
            <button
              className={styles.icon}
              type="button"
              aria-label="Change lighting"
              title="Change lighting"
              onClick={() => setLighting(lighting === "evening" ? "night" : lighting === "night" ? "day" : "evening")}
            >
              <Sun size={18} />
            </button>
            <button
              className={styles.icon}
              type="button"
              aria-label="Reset player"
              title="Reset player (R)"
              onClick={() => scene.current?.reset()}
            >
              <RotateCcw size={16} />
            </button>
          </div>
          {!overview && (
            <>
              <button
                ref={stick}
                className={styles.stick}
                type="button"
                aria-label="Movement joystick"
                onPointerDown={(event) => {
                  stickId.current = event.pointerId;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragStick(event);
                }}
                onPointerMove={dragStick}
                onPointerUp={releaseStick}
                onPointerCancel={releaseStick}
                onLostPointerCapture={releaseStick}
              >
                <span aria-hidden>
                  <Footprints size={24} />
                </span>
              </button>
              <button
                className={styles.run}
                type="button"
                aria-label="Run"
                aria-pressed={running}
                onClick={() => {
                  setRunning(!running);
                  scene.current?.setRun(!running);
                }}
              >
                <Footprints size={17} /> Run
              </button>
            </>
          )}
        </>
      )}

      {welcome && status !== "unavailable" && (
        <div className={styles.welcome} role="dialog" aria-modal="false" aria-labelledby="welcome-title">
          <div className={styles.welcomeCard}>
            <p className={styles.welcomeKicker}>
              <span className={styles.welcomeDot} aria-hidden /> Welcome to the Engineering Campus
            </p>
            <h2 id="welcome-title">{personal.name}</h2>
            <p className={styles.welcomeRole}>{personal.headline}</p>
            <p className={styles.welcomeIntro}>{personal.intro}</p>
            <dl className={styles.welcomeStats}>
              <div><dt>Roles</dt><dd>{experience.length}</dd></div>
              <div><dt>Papers</dt><dd>{research.length}</dd></div>
              <div><dt>Awards</dt><dd>{achievements.length}</dd></div>
              <div><dt>Buildings</dt><dd>{locations.length}</dd></div>
            </dl>
            <ul className={styles.welcomeFeatures} aria-label="Things to do">
              <li><MapPin size={14} aria-hidden /> Walk into {locations.length} portfolio buildings</li>
              <li><Sparkles size={14} aria-hidden /> Collect {insightFacts.length} insight orbs</li>
              <li><Trophy size={14} aria-hidden /> Shoot hoops and take penalties</li>
              <li><Navigation size={14} aria-hidden /> Ride the shuttle or a bicycle</li>
              <li><Sun size={14} aria-hidden /> Change the time and weather</li>
              <li><Camera size={14} aria-hidden /> Take photos of the campus</li>
            </ul>
            <div className={styles.welcomeActions}>
              <button
                type="button"
                className={styles.welcomePrimary}
                disabled={status !== "ready"}
                onClick={() => {
                  setWelcome(false);
                  try { sessionStorage.setItem(welcomeKey, "seen"); } catch { /* Storage may be blocked. */ }
                  canvas.current?.focus({ preventScroll: true });
                }}
              >
                {status === "ready" ? <>Enter the world <ArrowUpRight size={16} aria-hidden /></> : "Building the campus…"}
              </button>
              <Link href="/portfolio" prefetch={false} className={styles.welcomeSecondary}>
                Recruiter fast-track
              </Link>
              <Link href="/resume" prefetch={false} className={styles.welcomeSecondary}>
                <Download size={15} aria-hidden /> Résumé
              </Link>
            </div>
            <p className={styles.welcomeHint}>
              <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to move · drag to look · <kbd>M</kbd> for the map
            </p>
          </div>
        </div>
      )}
      {status !== "ready" && !(welcome && status === "loading") && (
        <div className={styles.statusCard} role="status">
          <span className={styles.loadingMark}><Image src="/images/brand/mark-light.png" alt="" width={32} height={31} /></span>
          <p>
            {status === "loading"
              ? "Opening the Engineering Campus…"
              : "The playable campus is unavailable on this device."}
          </p>
          <Link href="/portfolio">
            Open Quick Portfolio <ArrowUpRight size={15} />
          </Link>
          {status === "unavailable" && (
            <button
              type="button"
              onClick={() => {
                setStatus("loading");
                setAttempt((count) => count + 1);
              }}
            >
              Try again
            </button>
          )}
        </div>
      )}
      <div className={styles.transition} data-active={transition} aria-hidden />
      {overlay && (
        <dialog
          className={styles.dialog}
          ref={dialog}
          data-type={overlay.type}
          aria-labelledby="exploration-title"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className={styles.dialogInner}>
            <header className={styles.dialogHeader}>
              <div>
                <p>
                  {overlay.type === "content"
                    ? (locations.find(({ id }) => id === overlay.location)?.name ?? "Portfolio")
                    : personal.name}
                </p>
                <h2 id="exploration-title" ref={dialogTitle} tabIndex={-1}>
                  {overlayTitle}
                </h2>
              </div>
              <button
                className={styles.dialogClose}
                type="button"
                aria-label="Close"
                onClick={() => close()}
              >
                <X size={21} />
              </button>
            </header>
            {overlay.type === "content" && (
              <CampusPanelContext value={panelAction}>
                <div className={styles.dialogContent} key={overlay.id}>
                  {panels[overlay.id]}
                  {status === "ready" && room !== overlay.location && (
                    <button className={styles.visitLocation} type="button" onClick={() => walkTo(overlay.location)}>
                      <Navigation size={15} aria-hidden /> Walk to {locations.find(({ id }) => id === overlay.location)?.name}
                    </button>
                  )}
                </div>
              </CampusPanelContext>
            )}
            {overlay.type === "activity" && (
              <div className={styles.dialogContent}>
                <TownActivityPanel activity={overlay.id} onPlay={(input) => {
                  close();
                  scene.current?.playActivity(overlay.id, input);
                }} />
              </div>
            )}
            {guidebook && (
              <nav className={styles.guidebookNav} aria-label="Campus guidebook">
                {(Object.keys(guidebookTitles) as GuidebookView[]).map((view) => (
                  <button type="button" key={view} aria-current={view === overlay.type ? "page" : undefined} onClick={() => show({ type: view })}>
                    {guidebookTitles[view]}
                  </button>
                ))}
                <button type="button" onClick={() => show({ type: "map" })}>Map <ArrowUpRight size={14} aria-hidden /></button>
              </nav>
            )}
            {overlay.type === "journey" && (
              <VisitorDirectory journey={journey} choose={selectJourney} navigate={walkTo} read={readPlace}
                startTour={(id) => goToTourStop(id, 0)} available={status === "ready" && !transition} resume={resume} />
            )}
            {overlay.type === "knowledge" && <KnowledgeMap records={knowledge} read={readPlace} />}
            {overlay.type === "passport" && <CampusPassport stations={stations} visited={visited} discovered={discovered} read={readPlace} />}
            {overlay.type === "map" && (
              <div className={styles.mapDialog}>
                <div className={styles.mapTabs} aria-label="Campus map options">
                  <button
                    type="button"
                    aria-pressed={mapSection === "places"}
                    onClick={() => setMapSection("places")}
                  >
                    <MapPin size={15} aria-hidden /> Destinations
                  </button>
                  <button
                    type="button"
                    aria-pressed={mapSection === "tours"}
                    onClick={() => setMapSection("tours")}
                  >
                    <Compass size={15} aria-hidden /> Guided tours
                  </button>
                  <button type="button" onClick={() => show({ type: "journey" })}>
                    <BookOpen size={15} aria-hidden /> Visitor journeys
                  </button>
                </div>
                {mapSection === "tours" ? (
                  <ul className={styles.tourList}>
                    {(Object.keys(tours) as TourId[]).map((id) => (
                      <li key={id}>
                        <button
                          type="button"
                          aria-label={tours[id].name}
                          aria-describedby={`tour-description-${id}`}
                          disabled={status !== "ready" || transition}
                          onClick={() => goToTourStop(id, 0)}
                        >
                          <span>
                            <strong>{tours[id].name}</strong>
                            <small id={`tour-description-${id}`}>{tours[id].detail}</small>
                          </span>
                          <Play size={17} aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <>
                    <TownMap
                      marker={expandedMarker}
                      selected={destination}
                      route={route}
                      visited={visited}
                      choose={selectDestination}
                      district={mapDistrict || undefined}
                      seen={districtsVisited}
                      playerVisible={!room}
                    />
                    <div className={styles.mapFilters}>
                      <label>Search destinations<input type="search" value={mapSearch} onChange={(event) => setMapSearch(event.target.value)} /></label>
                      <label>District<select aria-label="District" value={mapDistrict} onChange={(event) => setMapDistrict(event.target.value as TownDistrict | "")}>
                        <option value="">All districts</option>
                        {townDistricts.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
                      </select></label>
                    </div>
                    <ul className={styles.destinations} aria-label="Destinations">
                      {mapDestinations.map(({ id, name, kind, district }) => {
                        const official = professionalDestinations.find((entry) => entry.id === id);
                        return <li key={id}>
                          <button
                            type="button"
                            aria-pressed={destination === id}
                            onClick={() => selectDestination(id)}
                          >
                            <i style={{ "--location": official?.color ?? townDistricts.find(({ id }) => id === district)?.color } as CSSProperties} data-kind={kind} />
                            <span>{name}</span>
                            {official && visited.includes(official.id) && (
                              <Check size={13} className={styles.visitedCheck} aria-hidden />
                            )}
                          </button>
                        </li>;
                      })}
                    </ul>
                    {mapDestinations.length === 0 && <p className={styles.routeHint} role="status">No matching destinations.</p>}
                    <div className={styles.mapButtons}>
                      {route.status === "blocked" && (
                        <p className={styles.routeHint} role="status">
                          No walking route found. Fast travel is available.
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={!destination || status !== "ready" || transition}
                        onClick={() => {
                          updateTour(null);
                          close();
                        }}
                      >
                        Set destination
                      </button>
                      <button
                        type="button"
                        disabled={!destination || status !== "ready" || transition}
                        onClick={walk}
                      >
                        <Navigation size={15} aria-hidden /> Walk there
                      </button>
                      <button
                        type="button"
                        disabled={!destination || status !== "ready" || transition}
                        className={styles.travel}
                        onClick={travel}
                      >
                        Fast travel <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
            {overlay.type === "settings" && (
              <div className={styles.settingsBody}>
                <div className={styles.settingsGrid}>
                  <fieldset className={styles.settingsGroup}>
                    <legend>Graphics quality</legend>
                    <div>
                      {profiles.map((profile) => (
                        <button
                          key={profile}
                          type="button"
                          aria-pressed={quality === profile}
                          onClick={() => {
                            setQuality(profile);
                            writeSaved("campus-quality", profile);
                          }}
                        >
                          {profile}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className={styles.settingsGroup}>
                    <legend>Time of day</legend>
                    <div>
                      {times.map((time) => (
                        <button
                          key={time}
                          type="button"
                          aria-pressed={lighting === time}
                          onClick={() => setLighting(time)}
                        >
                          {clockLabels[time]}
                        </button>
                      ))}
                    </div>
                    {clock && <output className={styles.townClock}>{clock.period} · {String(Math.floor(clock.hour)).padStart(2, "0")}:{String(Math.floor((clock.hour % 1) * 60)).padStart(2, "0")}</output>}
                    {lighting === "auto" && <label className={styles.cycleLength}>Full day length
                      <select value={dayLength} onChange={(event) => setDayLength(Number(event.target.value))} aria-label="Full day length">
                        {[15, 18, 24, 30].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
                      </select>
                    </label>}
                  </fieldset>
                  <fieldset className={styles.settingsGroup}>
                    <legend>Weather</legend>
                    <div>
                      {(Object.entries(weatherLabels) as [TownWeather, string][]).map(([value, label]) => (
                        <button type="button" key={value} aria-pressed={weather === value} onClick={() => setWeather(value)}>{label}</button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className={styles.settingsGroup}>
                    <legend>Camera</legend>
                    <div>
                      <button
                        type="button"
                        aria-pressed={preferences.view === "third"}
                        onClick={() => updatePreferences({ ...preferences, view: "third" })}
                      >
                        Third person
                      </button>
                      <button
                        type="button"
                        aria-pressed={preferences.view === "first"}
                        onClick={() => updatePreferences({ ...preferences, view: "first" })}
                      >
                        First person
                      </button>
                    </div>
                    <label className={styles.rangeSetting}>
                      <span>
                        Look sensitivity{" "}
                        <output aria-hidden>{Math.round(preferences.sensitivity * 100)}%</output>
                      </span>
                      <input
                        type="range"
                        min={0.5}
                        max={1.8}
                        step={0.05}
                        value={preferences.sensitivity}
                        onChange={(event) =>
                          updatePreferences({
                            ...preferences,
                            sensitivity: event.currentTarget.valueAsNumber,
                          })
                        }
                      />
                    </label>
                    <label className={styles.toggleSetting}>
                      <input
                        type="checkbox"
                        checked={preferences.invertY}
                        onChange={(event) =>
                          updatePreferences({
                            ...preferences,
                            invertY: event.currentTarget.checked,
                          })
                        }
                      />
                      Invert vertical look
                    </label>
                  </fieldset>
                  <fieldset className={styles.settingsGroup}>
                    <legend>Audio</legend>
                    <button
                      type="button"
                      aria-pressed={audioOn}
                      disabled={status !== "ready"}
                      onClick={toggleSound}
                    >
                      <Volume2 size={16} aria-hidden /> {audioOn ? "Mute sound" : "Enable sound"}
                    </button>
                    <label className={styles.rangeSetting}>
                      <span>
                        Volume <output aria-hidden>{Math.round(preferences.volume * 100)}%</output>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={preferences.volume}
                        onChange={(event) => {
                          const volume = event.currentTarget.valueAsNumber;
                          updatePreferences({ ...preferences, volume });
                          if (audioOn) scene.current?.sound(true, volume);
                        }}
                      />
                    </label>
                    {audioUnavailable && (
                      <p className={styles.routeHint} role="status">
                        Audio is unavailable in this browser.
                      </p>
                    )}
                  </fieldset>
                  <fieldset className={styles.settingsGroup}>
                    <legend>Exploration</legend>
                    <label className={styles.toggleSetting}>
                      <input
                        type="checkbox"
                        checked={preferences.clickToMove}
                        onChange={(event) =>
                          updatePreferences({
                            ...preferences,
                            clickToMove: event.currentTarget.checked,
                          })
                        }
                      />
                      Click or tap to walk
                    </label>
                    <label className={styles.toggleSetting}>
                      <input
                        type="checkbox"
                        checked={preferences.reduceMotion}
                        onChange={(event) =>
                          updatePreferences({
                            ...preferences,
                            reduceMotion: event.currentTarget.checked,
                          })
                        }
                      />
                      Reduce motion
                    </label>
                    <label className={styles.toggleSetting}>
                      <input
                        type="checkbox"
                        checked={preferences.skipArrival}
                        onChange={(event) =>
                          updatePreferences({
                            ...preferences,
                            skipArrival: event.currentTarget.checked,
                          })
                        }
                      />
                      Skip arrival on return
                    </label>
                  </fieldset>
                </div>
                <div className={styles.settingsFooter}>
                  <button
                    type="button"
                    onClick={() => {
                      setGuide(true);
                      close();
                    }}
                  >
                    Show controls guide
                  </button>
                  <button type="button" onClick={resetPreferences}>
                    Reset preferences
                  </button>
                  {hasFullscreen && (
                    <button
                      type="button"
                      onClick={() => {
                        const action = document.fullscreenElement
                          ? document.exitFullscreen()
                          : root.current?.requestFullscreen();
                        void action?.catch(() => {});
                      }}
                    >
                      <Maximize size={16} /> Toggle fullscreen
                    </button>
                  )}
                  <Link href="/overview" prefetch={false}>
                    Miniature campus and guided tour <ArrowUpRight size={16} />
                  </Link>
                  <Link href="/resume" prefetch={false}>
                    Résumé <ArrowUpRight size={16} />
                  </Link>
                  <Link href="/portfolio#contact" prefetch={false}>
                    Contact <ArrowUpRight size={16} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </dialog>
      )}
      <noscript>
        <div className={styles.noScript}>
          Explore the full <a href="/portfolio">Quick Portfolio</a>.
        </div>
      </noscript>
    </div>
  );
}
