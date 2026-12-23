"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Car,
  Check,
  ChevronsUpDown,
  LogOut,
  Compass,
  FileText,
  Gauge,
  HelpCircle,
  Map as MapIcon,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trophy,
  X,
  Navigation,
} from "lucide-react";
import { chapters, matches } from "./story";
import type { RenderQuality } from "@/features/world/exploration-render";
import { CampusPanelContext, type CampusPanelAction } from "@/features/world/exploration-panel-actions";
import { locations, type LocationId } from "@/features/world/locations";
import { insightFacts } from "@/features/world/town-insights";
import { personal } from "@/data/personal";
import type { Repo } from "@/lib/github";
import { ActivityOverlay, ExhibitCard } from "./activities";
import type { Activity, Exhibit } from "./interior-kit";
import { libraryBooks } from "./interiors";
import { CityMap, mapTargets, type MapTarget } from "./city-map";
import { games, landmarks, spawn } from "./layout";
import type { CityScene, FrameState } from "./scene";
import type { TimeMode } from "./sky";
import styles from "./city.module.css";

const insightsKey = "city-insights";
const welcomeKey = "city-welcome";
const qualityKey = "city-quality";
const booksKey = "city-books";
const storyKey = "city-story";

const timeOptions: { mode: TimeMode; label: string; icon: typeof Sun }[] = [
  { mode: "auto", label: "Live day cycle", icon: Compass },
  { mode: "morning", label: "Morning", icon: Sunrise },
  { mode: "noon", label: "Noon", icon: Sun },
  { mode: "sunset", label: "Sunset", icon: Sunset },
  { mode: "night", label: "Night", icon: Moon },
];

function read(key: string, storage: "local" | "session" = "local") {
  try {
    return (storage === "local" ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string, storage: "local" | "session" = "local") {
  try {
    (storage === "local" ? localStorage : sessionStorage).setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

function clock(hour: number) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Virtual joystick for touch devices. Reports x/y in [-1, 1]; y is negative forward. */
function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<number | null>(null);
  const update = (event: React.PointerEvent) => {
    const box = base.current!.getBoundingClientRect();
    const radius = box.width / 2;
    let x = (event.clientX - box.left - radius) / radius;
    let y = (event.clientY - box.top - radius) / radius;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    setKnob({ x, y });
    onMove(x, y);
  };
  const end = () => {
    active.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div
      ref={base}
      className={styles.joystick}
      onPointerDown={(event) => {
        active.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        update(event);
      }}
      onPointerMove={(event) => active.current === event.pointerId && update(event)}
      onPointerUp={end}
      onPointerCancel={end}
      aria-hidden
    >
      <span style={{ transform: `translate(${knob.x * 34}px, ${knob.y * 34}px)` }} />
    </div>
  );
}

export function City({ panels, resume, assistant, repos }: { panels: Record<string, ReactNode>; resume: boolean; assistant: ReactNode; repos: readonly Repo[] }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<CityScene | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [welcome, setWelcome] = useState(true);
  const [frame, setFrame] = useState<FrameState>({ mode: "outside", building: null, car: null, x: spawn.x, z: spawn.z, heading: spawn.heading, yaw: 0, hour: 16.8, prompt: null, game: null, speed: 0 });
  const [panel, setPanel] = useState<LocationId | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [time, setTime] = useState<TimeMode>("auto");
  const [quality, setQuality] = useState<RenderQuality>("medium");
  const [insights, setInsights] = useState<number[]>([]);
  const [insightCard, setInsightCard] = useState<number | "summary" | null>(null);
  const [touch, setTouch] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const insightsRef = useRef<number[]>([]);
  const [exhibit, setExhibit] = useState<{ exhibit: Exhibit; accent: string; prompt: string | null } | null>(null);
  const [activity, setActivity] = useState<{ activity: Activity; accent: string } | null>(null);
  const [elevator, setElevator] = useState(false);
  const [fade, setFade] = useState(0);
  const [books, setBooks] = useState<number[]>([]);
  // Story: index of the next chapter to complete; a chapter popup when one is done.
  const [story, setStory] = useState(0);
  const storyRef = useRef(0);
  const [chapterCard, setChapterCard] = useState<number | null>(null);
  const [storyHidden, setStoryHidden] = useState(false);
  const promptRef = useRef<string | null>(null);
  const router = useRouter();

  // Boot the 3D scene once; it is imported lazily so the HTML shell paints immediately.
  useEffect(() => {
    let disposed = false;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saved = read(qualityKey) as RenderQuality | null;
    const initialQuality: RenderQuality = saved ?? (coarse ? "low" : "medium");
    const stored = (() => {
      try {
        const list = JSON.parse(read(insightsKey) ?? "[]");
        return Array.isArray(list) ? list.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < insightFacts.length) : [];
      } catch {
        return [];
      }
    })();
    const seen = read(welcomeKey, "session") === "1";
    const storedBooks = (() => {
      try {
        const list = JSON.parse(read(booksKey) ?? "[]");
        return Array.isArray(list) ? list.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < libraryBooks.length) : [];
      } catch {
        return [];
      }
    })();
    insightsRef.current = stored;
    const storedStory = Math.min(chapters.length, Math.max(0, Number.parseInt(read(storyKey) ?? "0", 10) || 0));
    storyRef.current = storedStory;
    queueMicrotask(() => {
      setStory(storedStory);
      if (disposed) return;
      setTouch(coarse);
      setQuality(initialQuality);
      setInsights(stored);
      setWelcome(!seen);
      setBooks(storedBooks);
    });

    import("./scene")
      .then(({ createCityScene }) => {
        if (disposed || !host.current) return;
        try {
          scene.current = createCityScene(
            host.current,
            {
              frame: (state) => {
                promptRef.current = state.prompt?.id ?? null;
                setFrame(state);
              },
              exhibit: (item, accent) => setExhibit({ exhibit: item, accent, prompt: promptRef.current }),
              activity: (item, accent) => setActivity({ activity: item, accent }),
              elevator: () => setElevator(true),
              fade: () => setFade((n) => n + 1),
              book: (index, book) => {
                setBooks((list) => {
                  const next = list.includes(index) ? list : [...list, index];
                  write(booksKey, JSON.stringify(next));
                  setToast(`Book ${next.length}/${libraryBooks.length} · ${book.title}: ${book.body}`);
                  return next;
                });
              },
              open: (id) => setPanel(id),
              insight: (index) => {
                if (insightsRef.current.includes(index)) return;
                insightsRef.current = [...insightsRef.current, index];
                setInsights(insightsRef.current);
                write(insightsKey, JSON.stringify(insightsRef.current));
                setInsightCard(index);
              },
              quality: (next) => {
                setQuality(next);
                setToast("Graphics lowered for smoother motion");
              },
              lost: () => setFailed(true),
              toast: (text) => setToast(text),
              progress: (key) => {
                const index = storyRef.current;
                const chapter = chapters[index];
                if (!chapter || !matches(chapter, key)) return;
                storyRef.current = index + 1;
                write(storyKey, String(index + 1));
                setStory(index + 1);
                setChapterCard(index);
              },
            },
            { quality: initialQuality, collected: stored, reducedMotion, cinematic: !seen, coarse, adaptive: !saved, repos, books: storedBooks },
          );
          scene.current.setPaused(!seen);
          setReady(true);
        } catch (error) {
          console.error(error);
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      scene.current?.dispose();
      scene.current = null;
    };
    // The scene is created once; later prop changes do not rebuild the world.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const overlay = welcome || panel !== null || mapOpen || activity !== null || elevator;
  const outdoors = frame.mode === "outside" || frame.mode === "biking" || frame.mode === "driving" || frame.mode === "seated";
  const chapter = chapters[story] ?? null;
  useEffect(() => {
    scene.current?.setWaypoint(outdoors && chapter && !storyHidden ? { ...chapter.at, color: chapter.color } : null);
  }, [outdoors, chapter, storyHidden, ready]);
  useEffect(() => {
    if (chapterCard === null) return;
    const timer = setTimeout(() => setChapterCard(null), 14000);
    return () => clearTimeout(timer);
  }, [chapterCard]);
  useEffect(() => {
    scene.current?.setPaused(overlay);
  }, [overlay, ready]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.length > 80 ? 6500 : 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // The building dialog.
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (panel && !node.open) node.showModal();
    if (!panel && node.open) node.close();
  }, [panel]);

  const start = useCallback(() => {
    setWelcome(false);
    write(welcomeKey, "1", "session");
    scene.current?.start();
    host.current?.querySelector("canvas")?.focus();
  }, []);

  const travel = useCallback((target: MapTarget) => {
    scene.current?.travel(target.x, target.z, target.heading);
    setMapOpen(false);
    setToast(`Arrived at ${target.label}`);
  }, []);

  // Global shortcuts.
  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const busy = welcome || panel || activity || elevator;
      if (event.code === "KeyM" && !busy) setMapOpen((open) => !open);
      if (event.code === "KeyH" && !busy) setHelp((open) => !open);
      if (event.code === "Escape") {
        setMapOpen(false);
        setHelp(false);
        setInsightCard(null);
        setExhibit(null);
        setActivity(null);
        setElevator(false);
        setChapterCard(null);
      }
      if (event.code === "Enter" && welcome && ready) start();
    };
    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, [welcome, panel, ready, start, activity, elevator]);

  // Exhibit cards close when you walk away from the board.
  const promptId = frame.prompt?.id ?? null;
  useEffect(() => {
    if (exhibit && exhibit.prompt !== promptId) queueMicrotask(() => setExhibit(null));
  }, [exhibit, promptId]);

  const openAction = useCallback((action: CampusPanelAction) => {
    if (action.location) setPanel(action.location);
    else router.push("/overview");
  }, [router]);

  const chooseTime = (mode: TimeMode) => {
    setTime(mode);
    scene.current?.setTime(mode);
  };
  const chooseQuality = (next: RenderQuality) => {
    setQuality(next);
    write(qualityKey, next);
    scene.current?.setQuality(next);
  };

  const activeLandmark = panel ? landmarks.find((l) => l.id === panel) : null;
  const activeLocation = panel ? locations.find((l) => l.id === panel) : null;
  const game = frame.game;
  const complete = insights.length === insightFacts.length;
  const TimeIcon = timeOptions.find((o) => o.mode === time)!.icon;

  return (
    <CampusPanelContext.Provider value={openAction}>
      <main className={styles.city} data-city data-player-x={frame.x.toFixed(2)} data-player-z={frame.z.toFixed(2)}>
        <div ref={host} className={styles.canvas} />

        {!ready && !failed && (
          <div className={styles.loading} role="status">
            <span className={styles.spinner} aria-hidden />
            Building the city…
          </div>
        )}
        {failed && (
          <div className={styles.loading} role="alert">
            <strong>3D view unavailable on this device.</strong>
            <Link href="/portfolio" className={styles.primary}>Open the portfolio <ArrowUpRight size={16} aria-hidden /></Link>
          </div>
        )}

        {/* Identity */}
        <header className={styles.identity} data-hidden={welcome || undefined}>
          <div className={styles.mark} aria-hidden>{personal.firstName.slice(0, 1)}</div>
          <div>
            <strong>{personal.name}</strong>
            <span>{personal.headline}</span>
          </div>
          <nav className={styles.links} aria-label="Portfolio links">
            <Link href="/portfolio">Portfolio</Link>
            {resume && <Link href="/resume"><FileText size={14} aria-hidden /> Résumé</Link>}
          </nav>
        </header>

        {/* Tools */}
        <div className={styles.tools} data-hidden={welcome || undefined}>
          <button
            type="button"
            className={styles.huntChip}
            data-complete={complete || undefined}
            onClick={() => setInsightCard((card) => (card === "summary" ? null : "summary"))}
            aria-label={`Insight Hunt: ${insights.length} of ${insightFacts.length} collected`}
          >
            <Sparkles size={15} aria-hidden />
            <b>{insights.length}/{insightFacts.length}</b>
            <i style={{ "--progress": `${(insights.length / insightFacts.length) * 100}%` } as CSSProperties} aria-hidden />
          </button>
          <span className={styles.clock} aria-label={`Time ${clock(frame.hour)}`}>{clock(frame.hour)}</span>
          <div className={styles.menu}>
            <button type="button" className={styles.tool} aria-label="Time of day" title="Time of day">
              <TimeIcon size={18} aria-hidden />
            </button>
            <div className={styles.menuList} role="menu" aria-label="Time of day">
              {timeOptions.map(({ mode, label, icon: Icon }) => (
                <button key={mode} type="button" role="menuitemradio" aria-checked={time === mode} onClick={() => chooseTime(mode)}>
                  <Icon size={15} aria-hidden /> {label}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.menu}>
            <button type="button" className={styles.tool} aria-label="Graphics quality" title="Graphics quality">
              <Gauge size={18} aria-hidden />
            </button>
            <div className={styles.menuList} role="menu" aria-label="Graphics quality">
              {(["low", "medium", "high"] as RenderQuality[]).map((q) => (
                <button key={q} type="button" role="menuitemradio" aria-checked={quality === q} onClick={() => chooseQuality(q)}>
                  {q === "low" ? "Performance" : q === "medium" ? "Balanced" : "Cinematic"}
                </button>
              ))}
            </div>
          </div>
          <button type="button" className={styles.tool} onClick={() => setMapOpen(true)} aria-label="City map (M)" title="City map (M)">
            <MapIcon size={18} aria-hidden />
          </button>
          <button type="button" className={styles.tool} onClick={() => setHelp((open) => !open)} aria-label="Controls (H)" title="Controls (H)">
            <HelpCircle size={18} aria-hidden />
          </button>
        </div>

        {/* Minimap */}
        {!welcome && (
          <button type="button" className={styles.minimap} onClick={() => setMapOpen(true)} aria-label="Open the city map">
            <CityMap player={frame} />
          </button>
        )}

        {/* Interaction prompt */}
        {frame.prompt && !overlay && !exhibit && frame.mode !== "driving" && (
          <div className={styles.promptRow}>
            <button type="button" className={styles.prompt} onClick={() => scene.current?.press("interact", true)}>
              {!touch && <kbd>E</kbd>}
              <span>
                <strong>{frame.prompt.label}</strong>
                <small>{frame.prompt.sub}</small>
              </span>
            </button>
            {frame.prompt.kind === "door" && (
              <button type="button" className={styles.quick} onClick={() => frame.prompt?.kind === "door" && setPanel(frame.prompt.id as LocationId)}>
                Quick view
              </button>
            )}
          </div>
        )}

        {/* Inside a building */}
        {frame.building && !welcome && (
          <section className={styles.floorBar} style={{ "--accent": frame.building.accent } as CSSProperties} aria-label="Building">
            <Building2 size={16} aria-hidden />
            <div>
              <strong>{frame.building.name}</strong>
              <span>{frame.building.levels[frame.building.level].label} · {frame.building.levels[frame.building.level].name}</span>
            </div>
            {frame.building.levels.length > 1 && (
              <button type="button" onClick={() => setElevator(true)} aria-label="Change floor" title="Change floor"><ChevronsUpDown size={16} /></button>
            )}
            {frame.building.id === "learning" && (
              <span className={styles.bookCount} title="Glowing books found"><BookOpen size={14} aria-hidden /> {books.length}/{libraryBooks.length}</span>
            )}
            <button type="button" onClick={() => scene.current?.leave()} aria-label="Leave the building" title="Leave the building"><LogOut size={16} /></button>
          </section>
        )}

        {/* Driving */}
        {frame.car && !overlay && (
          <section className={styles.dash} aria-label={`Driving the ${frame.car.name}`}>
            <p className={styles.kicker}><Car size={13} aria-hidden /> {frame.car.name}</p>
            <div className={styles.speed}><b>{Math.round(frame.car.speed)}</b><span>km/h</span></div>
            <div className={styles.rev} aria-hidden><span style={{ width: `${Math.min(100, frame.car.speed / 1.3)}%` }} data-boost={frame.car.boost || undefined} /></div>
            <p className={styles.how}>
              {touch ? "Joystick to drive · Jump to brake" : <><kbd>W</kbd><kbd>S</kbd> drive · <kbd>A</kbd><kbd>D</kbd> steer · <kbd>Shift</kbd> boost · <kbd>Space</kbd> brake · <kbd>E</kbd> get out</>}
            </p>
            {touch && <button type="button" className={styles.secondary} onClick={() => scene.current?.press("interact", true)}>Get out</button>}
          </section>
        )}

        {frame.mode === "observe" && (
          <div className={styles.observe} aria-hidden>
            <span>Drag to look around · {touch ? "tap Back" : "E or Esc"} to step back</span>
            {touch && <button type="button" onClick={() => scene.current?.endObserve()}>Back</button>}
          </div>
        )}

        {exhibit && !overlay && (
          <ExhibitCard
            exhibit={exhibit.exhibit}
            accent={exhibit.accent}
            onClose={() => setExhibit(null)}
            onPanel={() => {
              setExhibit(null);
              if (frame.building) setPanel(frame.building.id);
            }}
          />
        )}

        {activity && (
          <ActivityOverlay activity={activity.activity} accent={activity.accent} onClose={() => setActivity(null)} />
        )}

        {elevator && frame.building && (
          <div className={styles.activityOverlay} role="dialog" aria-modal="true" aria-label="Elevator" style={{ "--accent": frame.building.accent } as CSSProperties}>
            <div className={`${styles.activityCard} ${styles.elevator}`}>
              <header>
                <div>
                  <p className={styles.kicker}><ChevronsUpDown size={13} aria-hidden /> Elevator</p>
                  <h2>{frame.building.name}</h2>
                </div>
                <button type="button" className={styles.close} onClick={() => setElevator(false)} aria-label="Close elevator"><X size={16} /></button>
              </header>
              <ol>
                {frame.building.levels.map((l, i) => i).reverse().map((i) => {
                  const l = frame.building!.levels[i];
                  const here = i === frame.building!.level;
                  return (
                    <li key={i}>
                      <button type="button" disabled={here} data-here={here || undefined} onClick={() => { setElevator(false); scene.current?.goToLevel(i); }}>
                        <b>{i === 0 ? "G" : l.label === "Roof" ? "R" : i}</b>
                        <span><strong>{l.name}</strong><small>{here ? "You are here" : l.label}</small></span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        )}

        {fade > 0 && <div key={fade} className={styles.fade} aria-hidden />}

        {/* Game scoreboard */}
        {game && !overlay && (
          <section className={styles.game} aria-live="polite" aria-label={game.name}>
            <p className={styles.kicker}><Trophy size={13} aria-hidden /> {game.name}</p>
            <dl>
              {game.stats.map((s) => (
                <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
              ))}
            </dl>
            <p className={styles.how}>{touch ? game.how.replace(/hold F/gi, "hold the action button").replace(/Space/g, "Jump") : game.how}</p>
            {game.charge !== null && (
              <div className={styles.power} aria-label={`Power ${Math.round(game.charge * 100)}%`}>
                {game.sweet && <i style={{ left: `${game.sweet[0] * 100}%`, width: `${(game.sweet[1] - game.sweet[0]) * 100}%` }} />}
                <span style={{ width: `${game.charge * 100}%` }} />
              </div>
            )}
            {game.message && <p className={styles.message}>{game.message}</p>}
          </section>
        )}

        {toast && <div className={styles.toast} role="status">{toast}</div>}

        {/* Story: "Umar's Journey" */}
        {ready && !welcome && !overlay && chapterCard === null && (
          storyHidden ? (
            <button type="button" className={`${styles.story} ${styles.storyMini}`} onClick={() => setStoryHidden(false)} aria-label="Show the story">
              <BookOpen size={14} aria-hidden /> {Math.min(story, chapters.length)}/{chapters.length}
            </button>
          ) : (
            <section className={styles.story} aria-label="Story" data-inside={frame.building ? "" : undefined} style={{ "--accent": chapter?.color ?? "#ffcf7a" } as CSSProperties}>
              <header>
                <p className={styles.kicker}><BookOpen size={13} aria-hidden /> {personal.firstName}&apos;s Journey · {Math.min(story + 1, chapters.length)}/{chapters.length}</p>
                <button type="button" className={styles.close} onClick={() => setStoryHidden(true)} aria-label="Hide the story"><X size={14} /></button>
              </header>
              {chapter ? (
                <>
                  <h3>{chapter.title}</h3>
                  <p><Navigation size={12} aria-hidden /> {chapter.objective}</p>
                </>
              ) : (
                <>
                  <h3>Story complete</h3>
                  <p>You have walked the whole journey. Keep exploring, or <button type="button" className={styles.link} onClick={() => { storyRef.current = 0; write(storyKey, "0"); setStory(0); }}>replay it</button>.</p>
                </>
              )}
              <div className={styles.storyBar}><span style={{ width: `${(story / chapters.length) * 100}%` }} /></div>
            </section>
          )
        )}
        {chapterCard !== null && !overlay && (
          <section className={styles.chapter} role="dialog" aria-label={`Chapter ${chapterCard + 1}`} style={{ "--accent": chapters[chapterCard].color } as CSSProperties}>
            <p className={styles.kicker}><BookOpen size={13} aria-hidden /> Chapter {chapterCard + 1} of {chapters.length} complete</p>
            <h2>{chapters[chapterCard].title}</h2>
            {chapters[chapterCard].story.map((line) => <p key={line}>{line}</p>)}
            <footer>
              {chapters[chapterCard + 1] ? <span>Next: {chapters[chapterCard + 1].title}</span> : <span>The end, for now.</span>}
              <button type="button" className={styles.primary} onClick={() => setChapterCard(null)}>Continue</button>
            </footer>
          </section>
        )}

        {/* Help */}
        {help && !welcome && (
          <section className={styles.help} aria-label="Controls">
            <button type="button" className={styles.close} onClick={() => setHelp(false)} aria-label="Close controls"><X size={16} /></button>
            <h2>Controls</h2>
            <ul>
              <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move</li>
              <li><kbd>Shift</kbd> Sprint · <kbd>C</kbd> Walk</li>
              <li><kbd>Space</kbd> Jump</li>
              <li><kbd>Drag</kbd> Look around · <kbd>Wheel</kbd> Zoom</li>
              <li><kbd>E</kbd> Enter buildings, read exhibits, ride elevators, get in a car</li>
              <li><kbd>W</kbd><kbd>S</kbd> Drive · <kbd>A</kbd><kbd>D</kbd> Steer · <kbd>Space</kbd> Brake</li>
              <li><kbd>F</kbd> Hold to charge, release to kick, shoot or bowl</li>
              <li><kbd>M</kbd> Map and fast travel</li>
            </ul>
          </section>
        )}

        {/* Insight card */}
        {insightCard !== null && !welcome && (
          <section className={styles.insight} aria-live="polite" aria-label={insightCard === "summary" ? "Insight Hunt" : "Insight discovered"}>
            <button type="button" className={styles.close} onClick={() => setInsightCard(null)} aria-label="Close insight"><X size={16} /></button>
            {insightCard === "summary" ? (
              <>
                <p className={styles.kicker}><Sparkles size={13} aria-hidden /> Insight Hunt</p>
                <h2>{complete ? "City decoded" : "Find the glowing beams"}</h2>
                <p>
                  Ten cyan light beams are hidden around the city: by the water, in the park, on the pier,
                  and even on top of the Sky Course. Walk into one to learn something about {personal.firstName}&apos;s work.
                </p>
                <div className={styles.progress} aria-hidden><span style={{ width: `${(insights.length / insightFacts.length) * 100}%` }} /></div>
                {insights.length > 0 && (
                  <ul className={styles.insightList}>
                    {insights.map((index) => (
                      <li key={index}>
                        <button type="button" onClick={() => setInsightCard(index)}><Check size={13} aria-hidden /> {insightFacts[index].kicker}</button>
                      </li>
                    ))}
                  </ul>
                )}
                {insights.length > 0 && (
                  <button
                    type="button"
                    className={styles.reset}
                    onClick={() => {
                      insightsRef.current = [];
                      setInsights([]);
                      write(insightsKey, "[]");
                      scene.current?.collect([]);
                    }}
                  >
                    <RotateCcw size={13} aria-hidden /> Restart the hunt
                  </button>
                )}
              </>
            ) : (
              <>
                <p className={styles.kicker}>
                  <Sparkles size={13} aria-hidden /> Insight {insights.indexOf(insightCard) + 1} of {insightFacts.length} · {insightFacts[insightCard].kicker}
                </p>
                <h2>{insightFacts[insightCard].title}</h2>
                <p>{insightFacts[insightCard].body}</p>
                <div className={styles.progress} aria-hidden><span style={{ width: `${(insights.length / insightFacts.length) * 100}%` }} /></div>
                {complete && (
                  <p className={styles.complete}><Trophy size={16} aria-hidden /> Every insight found. You now know {personal.firstName} better than most interviewers do.</p>
                )}
                {insightFacts[insightCard].href && (
                  <Link className={styles.primary} href={insightFacts[insightCard].href!}>
                    {insightFacts[insightCard].cta ?? "Learn more"} <ArrowUpRight size={15} aria-hidden />
                  </Link>
                )}
              </>
            )}
          </section>
        )}

        {/* Mobile controls */}
        {touch && !overlay && ready && (
          <>
            <Joystick onMove={(x, y) => scene.current?.setTouch(x, y)} />
            <div className={styles.buttons}>
              <button type="button" onPointerDown={() => scene.current?.press("jump", true)}>Jump</button>
              <button
                type="button"
                data-active={game ? true : undefined}
                onPointerDown={() => scene.current?.press(frame.prompt && frame.mode !== "driving" ? "interact" : frame.mode === "driving" ? "jump" : "action", true)}
                onPointerUp={() => scene.current?.press("action", false)}
                onPointerCancel={() => scene.current?.press("action", false)}
              >
                {frame.mode === "driving" ? "Brake" : frame.prompt ? "Use" : game?.id === "parkour" ? "—" : "Action"}
              </button>
            </div>
          </>
        )}

        {assistant && !welcome && <div className={styles.assistant}>{assistant}</div>}

        {/* Map overlay */}
        {mapOpen && (
          <div className={styles.mapOverlay} role="dialog" aria-modal="true" aria-label="City map">
            <div className={styles.mapCard}>
              <header>
                <div>
                  <p className={styles.kicker}><MapIcon size={13} aria-hidden /> Fast travel</p>
                  <h2>Where to?</h2>
                </div>
                <button type="button" className={styles.close} onClick={() => setMapOpen(false)} aria-label="Close map"><X size={16} /></button>
              </header>
              <CityMap player={frame} labels onPick={travel} className={styles.bigMap} />
              <div className={styles.targets}>
                {mapTargets.map((t) => (
                  <button key={t.id} type="button" onClick={() => travel(t)}>
                    <i style={{ background: t.color }} aria-hidden /> {t.label}
                    <small>{t.kind === "game" ? "Game" : locations.find((l) => l.id === t.id)?.section}</small>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Welcome */}
        {welcome && (
          <div className={styles.welcome}>
            <div className={styles.welcomeCard}>
              <p className={styles.kicker}><Sparkles size={13} aria-hidden /> Interactive portfolio</p>
              <h1>Welcome to <span>Umar&apos;s City</span></h1>
              <p className={styles.lead}>
                A harbour city built to show the work of {personal.name}, {personal.headline.split("·")[0].trim()}.
                Walk into any landmark: each one is a chapter of the portfolio, floor by floor. Take a car across town,
                kick a ball, shoot hoops, bowl a frame or race the Sky Course. Ride a bike to Sunset Beach, or follow
                the glowing beam through {personal.firstName}&apos;s story.
              </p>
              <ul className={styles.features}>
                <li><b>7</b> walk-in buildings</li>
                <li><b>12</b> games &amp; activities</li>
                <li><b>5</b> cars to drive</li>
              </ul>
              <div className={styles.welcomeActions}>
                <button type="button" className={styles.primary} onClick={start} disabled={!ready && !failed}>
                  {ready ? "Enter the city" : failed ? "Continue" : "Loading…"}
                </button>
                <Link href="/portfolio" className={styles.secondary}>Skip to the portfolio <ArrowUpRight size={15} aria-hidden /></Link>
              </div>
              <p className={styles.hint}>
                {touch ? "Use the joystick to move and drag to look." : "WASD to move · drag to look · E to enter · M for the map"}
              </p>
            </div>
          </div>
        )}

        {/* Building panel */}
        <dialog
          ref={dialog}
          className={styles.dialog}
          onClose={() => setPanel(null)}
          onClick={(event) => event.target === dialog.current && setPanel(null)}
          aria-labelledby="city-panel-title"
          style={{ "--accent": activeLandmark?.accent ?? "#3fd0ee" } as CSSProperties}
        >
          {panel && (
            <div className={styles.dialogBody}>
              <header>
                <div>
                  <p className={styles.kicker}>{activeLocation?.section}</p>
                  <h2 id="city-panel-title">{activeLandmark?.name}</h2>
                  <p className={styles.tagline}>{activeLandmark?.tagline}</p>
                </div>
                <button type="button" className={styles.close} onClick={() => setPanel(null)} aria-label="Leave the building"><X size={18} /></button>
              </header>
              <div className={styles.dialogContent}>{panels[panel]}</div>
            </div>
          )}
        </dialog>

        <p className={styles.srOnly} aria-live="polite">
          {games.find((g) => g.id === game?.id)?.name ?? ""}
        </p>
      </main>
    </CampusPanelContext.Provider>
  );
}
