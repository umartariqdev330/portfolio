"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BriefcaseBusiness,
  Compass,
  Cpu,
  FlaskConical,
  GraduationCap,
  List,
  MapPin,
  Maximize,
  Minus,
  Moon,
  Plus,
  RadioTower,
  RotateCcw,
  Settings2,
  Sun,
  X,
} from "lucide-react";
import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { personal } from "@/data/personal";
import type { CampusScene, GraphicsQuality } from "./campus-scene";
import { locations, locationFromHash, quickSections, type LocationId } from "./locations";
import styles from "./world.module.css";

const glyphs = {
  about: Compass,
  projects: Cpu,
  research: FlaskConical,
  experience: BriefcaseBusiness,
  learning: GraduationCap,
  skills: AudioLines,
  contact: RadioTower,
};
const qualityOptions = ["auto", "low", "medium", "high"] as const;
const number = (index: number) => String(index + 1).padStart(2, "0");
const locationCount = number(locations.length - 1);

export function World({ children, assistant }: { children: ReactNode; assistant: ReactNode }) {
  const content = Children.toArray(children);
  const [active, setActive] = useState<LocationId | null>(null);
  const [tour, setTour] = useState(false);
  const [night, setNight] = useState(false);
  const [quality, setQuality] = useState<GraphicsQuality>("auto");
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [attempt, setAttempt] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [supportsFullscreen, setSupportsFullscreen] = useState(false);
  const world = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const markers = useRef<Partial<Record<LocationId, HTMLAnchorElement>>>({});
  const scene = useRef<CampusScene | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const overview = useRef<HTMLAnchorElement>(null);
  const focusPending = useRef(false);
  const index = locations.findIndex((location) => location.id === active);
  const location = locations[index];
  const quickHref = active ? `/portfolio#${quickSections[active]}` : "/portfolio";

  const open = useCallback((id: LocationId, source?: HTMLElement) => {
    if (source) opener.current = source;
    focusPending.current = true;
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, "", `#${id}`);
    }
    setActive(id);
  }, []);

  const restoreFocus = useCallback(() => {
    requestAnimationFrame(() => {
      const trigger = opener.current;
      const visible =
        trigger?.isConnected &&
        trigger.getClientRects().length &&
        getComputedStyle(trigger).visibility === "visible";
      (visible ? trigger : overview.current)?.focus({ preventScroll: true });
      opener.current = null;
    });
  }, []);

  const close = useCallback(() => {
    setTour(false);
    setActive(null);
    focusPending.current = false;
    if (window.location.hash) {
      window.history.pushState(null, "", window.location.pathname + window.location.search);
    }
    restoreFocus();
  }, [restoreFocus]);

  useEffect(() => {
    const sync = () => {
      const id = locationFromHash(window.location.hash);
      focusPending.current = Boolean(id);
      if (!id && heading.current?.closest("aside")?.contains(document.activeElement))
        restoreFocus();
      setTour(false);
      setActive(id);
    };
    const key = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !(event.target instanceof HTMLElement && event.target.closest('[role="dialog"]')) &&
        locationFromHash(window.location.hash) &&
        !document.fullscreenElement
      )
        close();
    };
    const updateFullscreen = () => setFullscreen(document.fullscreenElement === world.current);
    const initial = requestAnimationFrame(() => {
      sync();
      setSupportsFullscreen(document.fullscreenEnabled);
      try {
        const saved = window.localStorage.getItem("campus-quality");
        const setting = qualityOptions.find((option) => option === saved);
        if (setting) setQuality(setting);
      } catch {
        /* Browsers can block local storage. */
      }
    });
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    document.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => {
      cancelAnimationFrame(initial);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", updateFullscreen);
    };
  }, [close, restoreFocus]);

  useEffect(() => {
    const surface = canvas.current;
    const frame = stage.current;
    if (!surface || !frame) return;
    let cancelled = false;
    const lost = (event: Event) => {
      event.preventDefault();
      scene.current?.suspend();
      setStatus("unavailable");
    };
    const restored = () => {
      setStatus("loading");
      setAttempt((previous) => previous + 1);
    };
    surface.addEventListener("webglcontextlost", lost);
    surface.addEventListener("webglcontextrestored", restored);
    import("./campus-scene")
      .then(({ mountCampus }) => {
        if (cancelled) return;
        scene.current = mountCampus(surface, frame, {
          select: open,
          position: (id, x, y, visible, hover) => {
            const marker = markers.current[id];
            if (!marker) return;
            marker.style.transform = `translate3d(${x}px,${y}px,0)`;
            marker.dataset.visible = String(visible);
            marker.dataset.hovered = String(hover);
          },
          unavailable: () => setStatus("unavailable"),
        });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("unavailable");
      });
    return () => {
      cancelled = true;
      surface.removeEventListener("webglcontextlost", lost);
      surface.removeEventListener("webglcontextrestored", restored);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [attempt, open]);

  useEffect(() => {
    scene.current?.focus(active);
  }, [active, status]);
  useEffect(() => {
    if (scrollArea.current) scrollArea.current.scrollTop = 0;
    if (active && focusPending.current) heading.current?.focus({ preventScroll: true });
    focusPending.current = false;
  }, [active]);

  useEffect(() => {
    scene.current?.setLighting(night);
  }, [night, status]);
  useEffect(() => {
    scene.current?.setQuality(quality);
  }, [quality, status]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, id: LocationId) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setTour(false);
    open(id, event.currentTarget);
  }

  function changeQuality(next: GraphicsQuality) {
    setQuality(next);
    try {
      window.localStorage.setItem("campus-quality", next);
    } catch {
      /* Settings remain active for this visit. */
    }
  }

  function step(direction: number) {
    const next = locations[index + direction];
    if (next) open(next.id);
    else close();
  }

  const controlsEnabled = status === "ready";

  return (
    <div className={styles.world} data-campus data-night={night || undefined} ref={world}>
      <header className={styles.header}>
        <Link
          className={styles.identity}
          href="/"
          ref={overview}
          onClick={(event) => {
            event.preventDefault();
            close();
            scene.current?.reset();
          }}
        >
          <span className={styles.mark} aria-hidden="true">
            <Image src="/images/brand/mark-light.png" width={22} height={22} alt="" />
          </span>
          <span>
            <strong>{personal.name}</strong>
            <small>AI ENGINEER</small>
          </span>
        </Link>
        <nav className={styles.modes} aria-label="Portfolio mode">
          <Link
            href="/"
            aria-current="page"
            onClick={(event) => {
              event.preventDefault();
              close();
              scene.current?.reset();
            }}
          >
            <Compass size={16} aria-hidden /> <span>Explore World</span>
          </Link>
          <Link href={quickHref} prefetch={false}>
            <List size={16} aria-hidden /> <span>Quick Portfolio</span>
          </Link>
        </nav>
        <div className={styles.headerActions}>
          {assistant}
          <Link href="/resume" className={styles.resume} prefetch={false}>
            <ArrowDownToLine size={15} aria-hidden /> Résumé
          </Link>
          <a
            href="/portfolio#contact"
            className={styles.contact}
            onClick={(event) => navigate(event, "contact")}
          >
            Contact <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
      </header>

      <div className={styles.frame} data-panel={Boolean(active)}>
        <div className={styles.grid} aria-hidden />
        <div className={styles.stage} data-status={status} ref={stage}>
          <canvas ref={canvas} aria-hidden="true" className={styles.canvas} />
          <div className={styles.markers} aria-label="Locations on the campus map">
            {locations.map(({ id, section, name, description, color }, markerIndex) => (
              <a
                key={id}
                className={styles.marker}
                href={`/portfolio#${quickSections[id]}`}
                ref={(element) => {
                  if (element) markers.current[id] = element;
                  else delete markers.current[id];
                }}
                data-visible="false"
                aria-label={`${name} · ${section}`}
                aria-current={active === id ? "location" : undefined}
                title={description}
                style={{ "--pin": color } as CSSProperties}
                onClick={(event) => navigate(event, id)}
              >
                <span className={styles.markerLabel}>
                  <b>{number(markerIndex)}</b>
                  <span>{name}</span>
                </span>
                <span aria-hidden className={styles.stem} />
              </a>
            ))}
          </div>
          {status !== "ready" && (
            <div className={styles.status} role="status">
              <Compass size={25} aria-hidden />
              {status === "loading" ? (
                <span>Opening the campus…</span>
              ) : (
                <>
                  <span>The 3D map is unavailable. All locations are below.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStatus("loading");
                      setAttempt((previous) => previous + 1);
                    }}
                  >
                    Retry 3D map
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <section className={styles.intro} hidden={Boolean(active)} aria-labelledby="campus-title">
          <p className={styles.kicker}>
            <span aria-hidden /> THE AI ENGINEERING CAMPUS
          </p>
          <h1 id="campus-title">
            Umar’s
            <br /> working <em>world.</em>
          </h1>
          <p className={styles.summary}>{personal.intro}</p>
          <button
            type="button"
            className={styles.primary}
            onClick={(event) => {
              setTour(true);
              open("about", event.currentTarget);
            }}
          >
            <Compass size={18} aria-hidden /> Start guided tour <ArrowRight size={16} aria-hidden />
          </button>
          <a
            className={styles.workLink}
            href="/portfolio#work"
            onClick={(event) => navigate(event, "projects")}
          >
            View projects <ArrowDownRight size={16} aria-hidden />
          </a>
          <div className={styles.coordinates}>
            <MapPin size={14} aria-hidden /> {personal.location}
          </div>
        </section>

        <div className={styles.mapCaption} aria-hidden="true">
          <Compass size={16} /> CAMPUS OVERVIEW
        </div>
        <div className={styles.controls} aria-label="Map controls">
          <div className={styles.controlStack}>
            <button
              type="button"
              aria-label="Zoom in"
              title="Zoom in"
              disabled={!controlsEnabled}
              onClick={() => scene.current?.zoom(1)}
            >
              <Plus size={19} />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              title="Zoom out"
              disabled={!controlsEnabled}
              onClick={() => scene.current?.zoom(-1)}
            >
              <Minus size={19} />
            </button>
            <button
              type="button"
              aria-label="Reset overview"
              title="Reset overview"
              disabled={!controlsEnabled}
              onClick={() => {
                close();
                scene.current?.reset();
              }}
            >
              <RotateCcw size={16} />
            </button>
          </div>
          <div className={styles.controlStack}>
            <button
              type="button"
              aria-label="Night lighting"
              aria-pressed={night}
              title={night ? "Switch to day" : "Switch to night"}
              disabled={!controlsEnabled}
              onClick={() => setNight(!night)}
            >
              {night ? <Sun size={18} /> : <Moon size={17} />}
            </button>
            <details className={styles.settings}>
              <summary aria-label="Map settings" title="Map settings">
                <Settings2 size={17} />
              </summary>
              <div className={styles.settingsMenu}>
                <fieldset>
                  <legend>Graphics quality</legend>
                  {qualityOptions.map((setting) => (
                    <label key={setting}>
                      <input
                        type="radio"
                        name="campus-quality"
                        checked={quality === setting}
                        onChange={() => changeQuality(setting)}
                      />{" "}
                      {setting}
                    </label>
                  ))}
                </fieldset>
                {supportsFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      const change = fullscreen
                        ? document.exitFullscreen()
                        : world.current?.requestFullscreen();
                      void change?.catch(() => {});
                    }}
                  >
                    <Maximize size={15} /> {fullscreen ? "Exit fullscreen" : "Fullscreen"}
                  </button>
                )}
              </div>
            </details>
          </div>
        </div>
        <p className={styles.mapHint}>
          <span>
            {status === "ready"
              ? "Drag to orbit · Scroll or pinch to zoom"
              : "Select a location below"}
          </span>
        </p>

        {location && (
          <aside className={styles.panel} aria-labelledby="location-title">
            <div className={styles.panelBar}>
              <span>
                <i style={{ background: location.color }} />{" "}
                {tour
                  ? `GUIDED TOUR · ${index + 1} / ${locations.length}`
                  : `${number(index)} / ${locationCount} · ${location.section.toUpperCase()}`}
              </span>
              <button
                type="button"
                aria-label={tour ? "Exit tour" : "Close location"}
                onClick={close}
              >
                <X size={20} />
              </button>
            </div>
            <div ref={scrollArea} className={styles.panelBody}>
              <h2 id="location-title" ref={heading} tabIndex={-1}>
                {location.name}
              </h2>
              <p className={styles.locationSummary}>{location.description}</p>
              {content[index]}
            </div>
            {tour && (
              <div className={styles.tourBar}>
                <progress
                  className="sr-only"
                  value={index + 1}
                  max={locations.length}
                  aria-label="Tour progress"
                />
                <button
                  type="button"
                  aria-label="Previous location"
                  title="Previous location"
                  disabled={index === 0}
                  onClick={() => step(-1)}
                >
                  <ArrowLeft size={17} />
                </button>
                <button type="button" className={styles.skip} onClick={() => step(1)}>
                  Skip stop
                </button>
                <button type="button" className={styles.primary} onClick={() => step(1)}>
                  {index + 1 === locations.length ? "Finish tour" : "Next location"}{" "}
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      <nav className={styles.dock} aria-label="Campus locations">
        <div className={styles.dockLabel}>
          <span aria-hidden />
          <b>Campus directory</b>
          <small>{locationCount} LOCATIONS</small>
        </div>
        <ol>
          {locations.map(({ id, section, name, color }, stop) => {
            const Icon = glyphs[id];
            return (
              <li key={id}>
                <a
                  href={`/portfolio#${quickSections[id]}`}
                  data-location={id}
                  aria-current={active === id ? "location" : undefined}
                  onClick={(event) => navigate(event, id)}
                  title={name}
                  style={{ "--pin": color } as CSSProperties}
                >
                  <span className={styles.dockIcon}>
                    <Icon size={17} strokeWidth={1.65} aria-hidden />
                  </span>
                  <span>
                    <small>{number(stop)}</small>
                    <strong>{section}</strong>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
      <noscript>
        <p className={styles.noScript}>
          The campus map needs JavaScript. <a href="/portfolio">Open the Quick Portfolio</a> to
          browse all sections.
        </p>
      </noscript>
    </div>
  );
}
