import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Color,
  type Object3D,
} from "three";
import type { Boundary, Collider } from "@/features/world/exploration-motion";
import type { LocationId } from "@/features/world/locations";
import { achievements, hackathons, workshops } from "@/data/achievements";
import { certifications } from "@/data/certifications";
import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { about, expertise, exploring, personal } from "@/data/personal";
import { research, universityPolicyEvaluation } from "@/data/research";
import { skillCategories, skills } from "@/data/skills";
import type { Repo } from "@/lib/github";
import { landmarks, type Landmark } from "./layout";
import {
  createMaterials,
  disposeTree,
  furniture,
  makeBoard,
  makeLettering,
  type Activity,
  type Book,
  type Exhibit,
  type InteriorStyle,
  type Piece,
} from "./interior-kit";

export type InteractKind = "exhibit" | "activity" | "elevator" | "exit" | "observe" | "book" | "panel";
export type Interactable = {
  id: string;
  kind: InteractKind;
  level: number;
  x: number;
  z: number;
  radius: number;
  label: string;
  sub?: string;
  exhibit?: Exhibit;
  activity?: Activity;
  panel?: LocationId;
  book?: number;
  object?: Object3D;
  /** For "observe": world heading and pitch of the zoomed view. */
  look?: { heading: number; pitch: number };
};
export type Level = {
  name: string;
  label: string;
  y: number;
  height: number;
  open: boolean;
  /** Raised far above the rest (a sky deck or pod). */
  elevated: boolean;
  /** Keep the building's exterior visible on this level (a roof deck). */
  exterior: boolean;
  bounds: Boundary;
  colliders: Collider[];
  cameraSolids: Collider[];
  interactables: Interactable[];
};
export type Interior = ReturnType<typeof buildInterior>;
export type InteriorContext = { repos: readonly Repo[]; books: readonly number[] };

type FloorSpec = { name: string; sub: string; height: number; y?: number; open?: boolean; exterior?: boolean; rect?: { u0: number; u1: number; v0: number; v1: number } };
type Facing = "out" | "in" | "left" | "right";
const facingAngle: Record<Facing, number> = { out: 0, in: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
const facingDir: Record<Facing, [number, number]> = { out: [0, -1], in: [0, 1], left: [-1, 0], right: [1, 0] };

/* ───────────── Shared content ───────────── */

const short = (text: string, max = 46) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const firstSentence = (text: string) => text.split(/(?<=\.)\s/)[0];

/** Six books hidden in the Academy: each reveals a credential or event. */
export const libraryBooks: Book[] = [
  ...certifications.map((c) => ({ title: c.title, body: c.issuer ? `Professional certificate from ${c.issuer}.` : "Professional certification in applied generative and agentic AI." })),
  ...hackathons.map((h) => ({ title: h.name, body: `${h.result ? `${h.result}. ` : ""}${h.summary}` })),
  ...workshops.map((w) => ({ title: w.title, body: `${w.role}, ${w.organisation} (${w.date}). ${w.highlights[0] ?? ""}` })),
].slice(0, 6);

const current = experience.find((e) => e.current) ?? experience[0];
const welcomeQuiz: Activity = {
  kind: "quiz",
  id: "welcome-quiz",
  title: `How well do you know ${personal.firstName}?`,
  intro: "Five quick questions. Every answer is somewhere in this city.",
  questions: [
    { q: `Where does ${personal.firstName} work as an ${current.role}?`, options: [current.company, "Synctom", "Sapphire Technologies", "Bahria University"].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4), answer: 0, note: `${current.role} at ${current.company} since ${current.start}.` },
    { q: "Which degree is currently in progress?", options: [education[0].degree, "MBA in Technology Management", "BS in Physics", "PhD in Computer Science"], answer: 0, note: `${education[0].degree}, ${education[0].institution}.` },
    { q: "Where was the Agentic Hybrid RAG paper accepted?", options: [research[0].status ?? "", "NeurIPS 2025", "ACL 2024", "CVPR 2026"], answer: 0, note: short(research[0].title, 90) },
    { q: "Which framework orchestrates the multi-step agents?", options: ["LangGraph", "Unity", "Laravel", "Flutter"], answer: 0, note: "LangChain, LangGraph and MCP power the agent workflows." },
    { q: `Which city is ${personal.firstName} based in?`, options: [personal.location.split(",")[0], "Karachi", "Dubai", "London"], answer: 0 },
  ],
};

const paperQuiz: Activity = {
  kind: "quiz",
  id: "paper-match",
  title: "Paper match",
  intro: "Match each paper to where it was published.",
  questions: research.map((paper, index) => {
    const venues = research.map((p) => p.status ?? "Unpublished");
    const options = [venues[index], ...venues.filter((_, i) => i !== index)].slice(0, 4);
    return { q: short(paper.title, 90), options, answer: 0, note: paper.area };
  }),
};

const instructor = experience.find((e) => /instructor|teach/i.test(e.role));
const classroomQuiz: Activity = {
  kind: "quiz",
  id: "classroom-quiz",
  title: "Lab pop quiz",
  intro: "A quick check-in from the Introduction to Data Science lab.",
  questions: [
    { q: "Which tool was taught for dashboards and reporting?", options: ["Power BI", "Photoshop", "AutoCAD", "Figma"], answer: 0 },
    { q: "Which language were the lab sessions taught in?", options: ["Python", "COBOL", "Swift", "Haskell"], answer: 0 },
    { q: "What comes before modelling in a data science project?", options: ["Data preprocessing", "Deployment", "Marketing", "Billing"], answer: 0, note: instructor?.highlights[0] },
  ],
};

const typing: Activity = {
  kind: "typing",
  id: "ship-it",
  title: "Ship it: typing sprint",
  intro: "Type the line exactly as shown. Your speed and accuracy are measured.",
  texts: experience.flatMap((e) => e.highlights.map(firstSentence)).filter((t) => t.length > 50 && t.length < 150).slice(0, 6),
};

const memory: Activity = {
  kind: "memory",
  id: "stack-match",
  title: "Stack match",
  intro: "Flip two cards at a time. Match each tool with its category.",
  pairs: skillCategories.slice(0, 6).map((category) => ({ a: skills.find((s) => s.category === category)!.name, b: category })),
};

function stackQuiz(repos: readonly Repo[]): Activity {
  const typed = repos.filter((r) => r.language);
  const languages = Array.from(new Set(typed.map((r) => r.language!)));
  if (typed.length >= 3 && languages.length >= 2) {
    const pool = Array.from(new Set([...languages, "Python", "TypeScript", "Go", "Rust"]));
    return {
      kind: "quiz",
      id: "stack-quiz",
      title: "Guess the language",
      intro: "Each repository on the GitHub wall: which language is it mostly written in?",
      questions: typed.slice(0, 5).map((repo) => {
        const others = pool.filter((l) => l !== repo.language).slice(0, 3);
        return { q: `${repo.name}${repo.description ? ` — ${short(repo.description, 70)}` : ""}`, options: [repo.language!, ...others], answer: 0 };
      }),
    };
  }
  return {
    kind: "quiz",
    id: "stack-quiz",
    title: "Hackathon stack quiz",
    intro: "What powered the hackathon builds on this floor?",
    questions: hackathons.map((h) => ({ q: `Which technology was part of “${h.name}”?`, options: [h.tags[0], "COBOL", "jQuery", "Excel macros"], answer: 0, note: h.summary })),
  };
}

/* ───────────── Builder ───────────── */

function createBuilder(landmark: Landmark, style: InteriorStyle, specs: FloorSpec[], core: { u: number; v: number } | null) {
  const h = landmark.door.heading;
  const f = { x: Math.sin(h), z: -Math.cos(h) };
  const r = { x: Math.cos(h), z: Math.sin(h) };
  const W = Math.round(Math.abs(r.x) * landmark.width + Math.abs(r.z) * landmark.depth);
  const D = Math.round(Math.abs(f.x) * landmark.width + Math.abs(f.z) * landmark.depth);
  const coreAt = core ?? { u: 0, v: D - 1.9 };
  const { material: m, textures } = createMaterials(style);
  const kit = furniture(m);
  const deck = new MeshStandardMaterial({ color: "#6f6a63", roughness: 0.85 });
  const root = new Group();
  root.name = `${landmark.name} interior`;
  root.position.set(landmark.door.x, 0, landmark.door.z);
  root.rotation.y = -h;

  const world = (u: number, v: number) => ({ x: landmark.door.x + r.x * u + f.x * v, z: landmark.door.z + r.z * u + f.z * v });
  const box = (u0: number, u1: number, v0: number, v1: number): Boundary => {
    const a = world(u0, v0), b = world(u1, v1);
    return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
  };

  let y = 0.08;
  const levels: (Level & { group: Group; rect: NonNullable<FloorSpec["rect"]> })[] = specs.map((spec, index) => {
    const levelY = spec.y ?? y;
    y = levelY + spec.height;
    const rect = spec.rect ?? { u0: -W / 2, u1: W / 2, v0: 0, v1: D };
    const group = new Group();
    group.position.y = levelY;
    root.add(group);
    return {
      name: spec.name,
      label: index === 0 ? "Ground floor" : spec.open ? "Roof" : `Floor ${index}`,
      y: levelY,
      height: spec.height,
      open: !!spec.open,
      elevated: spec.y !== undefined,
      exterior: !!spec.exterior,
      bounds: box(rect.u0, rect.u1, rect.v0, rect.v1),
      colliders: [],
      cameraSolids: [],
      interactables: [],
      group,
      rect,
    };
  });

  const mesh = (geometry: BoxGeometry | PlaneGeometry, material: MeshStandardMaterial, u: number, yy: number, v: number, shadow = true) => {
    const object = new Mesh(geometry, material);
    object.position.set(u, yy, -v);
    object.castShadow = shadow;
    object.receiveShadow = true;
    return object;
  };

  function solid(level: number, u0: number, u1: number, v0: number, v1: number, height: number, camera = false) {
    const L = levels[level];
    const c: Collider = { ...box(u0, u1, v0, v1), height: L.y + height };
    L.colliders.push(c);
    if (camera) L.cameraSolids.push({ ...c, bottom: L.y - 0.3 });
  }

  // Shell: slab, ceiling, lights, curtain walls, solid back wall and the elevator core.
  levels.forEach((L, index) => {
    const { u0, u1, v0, v1 } = L.rect;
    const w = u1 - u0, d = v1 - v0, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    L.group.add(mesh(new BoxGeometry(w, 0.3, d), L.open ? deck : m.floor, cu, -0.15, cv, false));
    if (!L.open) {
      L.group.add(mesh(new BoxGeometry(w, 0.2, d), m.ceiling, cu, L.height - 0.1, cv));
      for (let v = v0 + 2.5; v < v1 - 1.5; v += 3.2) L.group.add(mesh(new BoxGeometry(w - 2.4, 0.03, 0.28), m.light, cu, L.height - 0.215, v, false));
    }
    const wallHeight = L.open ? 1.1 : L.height - 0.2;
    const sides: { a: [number, number]; b: [number, number]; side: "front" | "back" | "left" | "right" }[] = [
      { a: [u0, v0], b: [u1, v0], side: "front" },
      { a: [u0, v1], b: [u1, v1], side: "back" },
      { a: [u0, v0], b: [u0, v1], side: "left" },
      { a: [u1, v0], b: [u1, v1], side: "right" },
    ];
    for (const { a, b, side } of sides) {
      const alongU = a[1] === b[1];
      const length = alongU ? b[0] - a[0] : b[1] - a[1];
      const mu = (a[0] + b[0]) / 2, mv = (a[1] + b[1]) / 2;
      const solidBack = side === "back" && !L.open;
      if (solidBack) {
        L.group.add(mesh(new BoxGeometry(alongU ? length : 0.3, wallHeight, alongU ? 0.3 : length), m.wall, mu, wallHeight / 2, mv));
      } else {
        const pane = mesh(new BoxGeometry(alongU ? length : 0.04, wallHeight, alongU ? 0.04 : length), m.glass, mu, wallHeight / 2, mv, false);
        pane.renderOrder = 3;
        L.group.add(pane);
        const step = L.open ? 2 : 1.6;
        for (let t = 0; t <= length + 0.01; t += step) {
          const pu = alongU ? a[0] + t : a[0], pv = alongU ? a[1] : a[1] + t;
          L.group.add(mesh(new BoxGeometry(0.06, wallHeight, 0.06), m.mullion, pu, wallHeight / 2, pv));
        }
        L.group.add(mesh(new BoxGeometry(alongU ? length : 0.08, 0.06, alongU ? 0.08 : length), m.mullion, mu, wallHeight, mv, false));
        if (!L.open) L.group.add(mesh(new BoxGeometry(alongU ? length : 0.1, 0.12, alongU ? 0.1 : length), m.accent, mu, 0.06, mv, false));
      }
      const t = 0.15;
      if (alongU) solid(index, u0, u1, mv - t, mv + t, L.open ? 3 : L.height, true);
      else solid(index, mu - t, mu + t, v0, v1, L.open ? 3 : L.height, true);
    }
    // Entrance doors on the ground floor.
    if (index === 0) {
      L.group.add(mesh(new BoxGeometry(3.4, 0.12, 0.12), m.mullion, 0, 3.1, 0.02));
      L.group.add(mesh(new BoxGeometry(0.05, 3, 0.1), m.mullion, 0, 1.5, 0.02));
      const mat = mesh(new PlaneGeometry(3.2, 2).rotateX(-Math.PI / 2), m.rug, 0, 0.015, 1.2, false);
      L.group.add(mat);
      L.interactables.push({ id: "exit", kind: "exit", level: 0, ...world(0, 1.1), radius: 1.5, label: "Leave the building", sub: "Back to the street" });
    }
    // Elevator core.
    {
      const cu0 = coreAt.u - 1.7, cu1 = coreAt.u + 1.7, cv0 = coreAt.v - 1.7, cv1 = coreAt.v + 1.7;
      const coreHeight = L.open ? 3.2 : L.height - 0.2;
      L.group.add(mesh(new BoxGeometry(3.4, coreHeight, 3.4), m.wall, coreAt.u, coreHeight / 2, coreAt.v));
      L.group.add(mesh(new BoxGeometry(1.5, 2.4, 0.06), m.metal, coreAt.u, 1.2, cv0 - 0.02));
      L.group.add(mesh(new BoxGeometry(0.02, 2.4, 0.08), m.black, coreAt.u, 1.2, cv0 - 0.04, false));
      L.group.add(mesh(new BoxGeometry(1.7, 0.08, 0.08), m.accent, coreAt.u, 2.5, cv0 - 0.04, false));
      const sign = new Mesh(new PlaneGeometry(3.2, 0.8), new MeshStandardMaterial({ map: makeLettering(L.name, L.label, style.accent, style.dark), transparent: true, roughness: 0.6 }));
      sign.position.set(coreAt.u - 0.05, Math.min(coreHeight - 0.5, 3.1), -(cv0 - 0.03));
      L.group.add(sign);
      solid(index, cu0, cu1, cv0, cv1, L.open ? 3.2 : L.height, true);
      if (L.elevated && !L.exterior) {
        const shaft = mesh(new BoxGeometry(3.4, L.y, 3.4), m.wall, coreAt.u, -L.y / 2 - 0.3, coreAt.v);
        L.group.add(shaft);
      }
      if (levels.length > 1) {
        L.interactables.push({ id: `elevator-${index}`, kind: "elevator", level: index, ...world(coreAt.u, cv0 - 1.1), radius: 1.4, label: "Call the elevator", sub: L.label + " · " + L.name });
      }
    }
  });

  /** Places a piece in local coordinates. */
  function place(level: number, piece: Piece, u: number, v: number, facing: Facing = "out", lift = 0) {
    const L = levels[level];
    piece.object.position.set(u, lift, -v);
    piece.object.rotation.y = facingAngle[facing];
    L.group.add(piece.object);
    const sideways = facing === "left" || facing === "right";
    const hw = (sideways ? piece.d : piece.w) / 2, hd = (sideways ? piece.w : piece.d) / 2;
    if (piece.solid !== false && piece.h > 0.05) solid(level, u - hw, u + hw, v - hd, v + hd, piece.h + lift);
    return piece.object;
  }

  /** A display board on a slim partition, readable from the front. */
  function board(level: number, exhibit: Exhibit, u: number, v: number, facing: Facing = "out", size: { w?: number; h?: number } = {}) {
    const w = size.w ?? 3.4, h2 = size.h ?? 2.1;
    const group = new Group();
    const top = 0.55 + h2 + 0.25;
    group.add(new Mesh(new BoxGeometry(w + 0.3, top, 0.16), m.wall));
    (group.children[0] as Mesh).position.y = top / 2;
    group.children[0].castShadow = true;
    const texture = makeBoard({ kicker: exhibit.kicker, title: exhibit.title, meta: exhibit.meta, lines: exhibit.bullets ?? exhibit.body, tags: exhibit.tags, image: exhibit.image, stat: exhibit.stat, accent: style.accent, theme: style.dark ? "dark" : "light" });
    const face = new Mesh(new PlaneGeometry(w, h2), new MeshBasicMaterial({ map: texture, color: style.dark ? "#ffffff" : "#e4e2dd", toneMapped: false }));
    face.position.set(0, 0.55 + h2 / 2, 0.085);
    group.add(face);
    // The same board on the back: upper floors are entered from the elevator at the rear,
    // so a board must read from either side.
    const back = new Mesh(face.geometry, face.material);
    back.position.set(0, 0.55 + h2 / 2, -0.085);
    back.rotation.y = Math.PI;
    group.add(back);
    const strip = new Mesh(new BoxGeometry(w + 0.3, 0.05, 0.05), m.accent);
    strip.position.set(0, top, 0.06);
    group.add(strip);
    place(level, { object: group, w: w + 0.3, d: 0.3, h: top }, u, v, facing);
    const [du, dv] = facingDir[facing];
    levels[level].interactables.push({ id: exhibit.id, kind: exhibit.panel ? "panel" : "exhibit", level, ...world(u + du * 1.5, v + dv * 1.5), radius: 1.6, label: exhibit.panel ? "Open the full section" : `Read: ${short(exhibit.title, 40)}`, sub: exhibit.kicker, exhibit, panel: exhibit.panel });
    levels[level].interactables.push({ id: exhibit.id, kind: exhibit.panel ? "panel" : "exhibit", level, ...world(u - du * 1.5, v - dv * 1.5), radius: 1.6, label: exhibit.panel ? "Open the full section" : `Read: ${short(exhibit.title, 40)}`, sub: exhibit.kicker, exhibit, panel: exhibit.panel });
  }

  function activityAt(level: number, activity: Activity | "observe", piece: Piece, u: number, v: number, facing: Facing = "out", label?: string) {
    place(level, piece, u, v, facing);
    const [du, dv] = facingDir[facing];
    const isObserve = activity === "observe";
    const from = world(u + du * 1.1, v + dv * 1.1), to = world(u, v);
    const telescope = (label ?? "").includes("telescope");
    levels[level].interactables.push({
      id: isObserve ? `observe-${level}-${u}-${v}` : activity.id,
      kind: isObserve ? "observe" : "activity",
      level,
      ...world(u + du * 1.1, v + dv * 1.1),
      radius: 1.5,
      label: label ?? (isObserve ? "Look through the binoculars" : `Play: ${activity.title}`),
      sub: isObserve ? "Zoomed view of the city" : "Activity",
      activity: isObserve ? undefined : activity,
      look: isObserve ? { heading: Math.atan2(to.x - from.x, -(to.z - from.z)), pitch: telescope ? 0.75 : -0.3 } : undefined,
    });
  }

  function kiosk(level: number, panel: LocationId, u: number, v: number, facing: Facing = "out") {
    const piece = kit.kiosk();
    place(level, piece, u, v, facing);
    const [du, dv] = facingDir[facing];
    levels[level].interactables.push({ id: `directory-${level}`, kind: "panel", level, ...world(u + du * 1.1, v + dv * 1.1), radius: 1.4, label: "Open the full section", sub: "Directory kiosk", panel });
  }

  function book(level: number, index: number, u: number, v: number, collected: boolean, height = 1) {
    const object = new Group();
    const cover = new Mesh(new BoxGeometry(0.34, 0.46, 0.08), new MeshStandardMaterial({ color: "#ffcf7a", emissive: new Color("#ffb347"), emissiveIntensity: 1.6 }));
    const pages = new Mesh(new BoxGeometry(0.3, 0.42, 0.085), m.white);
    object.add(cover, pages);
    object.position.set(u, height, -v);
    object.name = "spin";
    object.visible = !collected;
    levels[level].group.add(object);
    levels[level].interactables.push({ id: `book-${index}`, kind: "book", level, ...world(u, v), radius: 1.1, label: "Book", book: index, object });
  }

  const lights = [0, 1, 2].map(() => {
    const light = new PointLight("#ffe9cf", 0, 18, 1.4);
    root.add(light);
    return light;
  });
  const spinners: Object3D[] = [];
  let time = 0;

  return {
    W, D, kit, m, levels, root, world, place, board, activityAt, kiosk, book, solid,
    finish() {
      root.traverse((o) => { if (o.name === "spin") spinners.push(o); });
      root.updateMatrixWorld(true);
      return {
        id: landmark.id,
        name: landmark.name,
        accent: landmark.accent,
        root,
        levels: levels as Level[],
        entry: { ...world(0, 3.2), heading: h },
        door: world(0, 0.4),
        exit: { x: landmark.door.x - f.x * 2.8, z: landmark.door.z - f.z * 2.8, heading: h + Math.PI },
        update(delta: number, level: number, darkness: number) {
          time += delta;
          const L = levels[level];
          const { u0, u1, v0, v1 } = L.rect;
          const spots: [number, number][] = [[u0 + (u1 - u0) * 0.27, v0 + (v1 - v0) * 0.3], [u0 + (u1 - u0) * 0.73, v0 + (v1 - v0) * 0.62], [(u0 + u1) / 2, v0 + (v1 - v0) * 0.85]];
          lights.forEach((light, i) => {
            light.position.set(spots[i][0], L.y + L.height - 0.8, -spots[i][1]);
            light.intensity = L.open ? 0 : 8 + darkness * 8;
          });
          for (const s of spinners) s.rotation.y = time * 0.9;
          m.accent.emissiveIntensity = 0.45 + darkness * 0.6;
          m.light.emissiveIntensity = 0.55 + darkness * 0.4;
        },
        dispose() {
          disposeTree(root);
          textures.forEach((t) => t.dispose());
          lights.forEach((l) => l.dispose());
        },
      };
    },
  };
}


/* ───────────── The seven buildings ───────────── */

const styles: Record<LocationId, InteriorStyle> = {
  about: { floor: "oak", floorColor: "#e7d6bd", wall: "#f3f1ec", ceiling: "#fafaf8", accent: "#3fd0ee", wood: "#b88a5a", fabric: "#2f4858", metal: "#9aa3ab", dark: false },
  learning: { floor: "walnut", floorColor: "#a77b52", wall: "#f1ebe0", ceiling: "#f7f3ec", accent: "#e0a93b", wood: "#6e4a2f", fabric: "#2e4a3e", metal: "#b9975b", dark: false },
  experience: { floor: "terrazzo", floorColor: "#cfcac2", wall: "#2a2f36", ceiling: "#f2f2f0", accent: "#ff8a5c", wood: "#5b3b28", fabric: "#46525e", metal: "#2b3137", dark: true },
  projects: { floor: "epoxy", floorColor: "#eef1f4", wall: "#11161c", ceiling: "#f4f6f8", accent: "#3fd0ee", wood: "#d9dde1", fabric: "#1d2a36", metal: "#c7ccd1", dark: true },
  research: { floor: "marble", floorColor: "#ecebf2", wall: "#1d1b2e", ceiling: "#f6f6fa", accent: "#9b8cff", wood: "#e6e3ef", fabric: "#3b3560", metal: "#b8b4cc", dark: true },
  skills: { floor: "concrete", floorColor: "#b8b5ae", wall: "#25302a", ceiling: "#d9d9d6", accent: "#7cf0a0", wood: "#b0844f", fabric: "#2f3d35", metal: "#5d666e", dark: true },
  contact: { floor: "marble", floorColor: "#e9e6ea", wall: "#1b1f2b", ceiling: "#f5f5f7", accent: "#ff5f8a", wood: "#3c2f35", fabric: "#2d3346", metal: "#b6bac4", dark: true },
};

export function buildInterior(id: LocationId, context: InteriorContext) {
  const landmark = landmarks.find((l) => l.id === id)!;
  const style = styles[id];
  const collected = (n: number) => context.books.includes(n);

  if (id === "about") {
    const b = createBuilder(landmark, style, [
      { name: "Reception", sub: "", height: 4.2 },
      { name: "Studio Lounge", sub: "", height: 3.8 },
    ], null);
    const { kit, W, D } = b;
    b.place(0, kit.rug(4, 3), -3.4, 4.2);
    b.place(0, kit.sofa(2.4), -3.4, 3.1, "in");
    b.place(0, kit.coffeeTable(), -3.4, 4.4);
    b.place(0, kit.sofa(2.4), -3.4, 5.8, "out");
    b.place(0, kit.counter(3.6), 4.1, 7.5, "left");
    b.place(0, kit.chair(), 5.2, 7.5, "left");
    b.place(0, kit.hologram(style.accent), 0, 10.2);
    b.kiosk(0, "about", 3.6, 2.6, "out");
    b.board(0, { id: "about-umar", kicker: "Meet " + personal.firstName, title: personal.name, meta: personal.headline, body: [about[0], about[1]], image: personal.portrait, tags: [...personal.focus] }, -W / 2 + 0.5, 11.5, "right", { w: 3.8, h: 2.3 });
    b.board(0, { id: "now", kicker: "Right now", title: `${current.role} · ${current.company}`, meta: `${current.start} – ${current.end} · ${current.location}`, bullets: current.highlights.slice(0, 3), tags: current.tags }, W / 2 - 0.5, 13, "left", { w: 3.8, h: 2.3 });
    b.activityAt(0, welcomeQuiz, kit.kiosk(), -3.6, 15.6, "right", "Play: How well do you know " + personal.firstName + "?");
    b.place(0, kit.plant(1.2), -W / 2 + 0.7, 1);
    b.place(0, kit.plant(1.2), W / 2 - 0.7, 1);
    b.place(0, kit.plant(1), W / 2 - 0.7, D - 4.5);
    // Upper lounge.
    b.board(1, { id: "how-i-build", kicker: "How I build", title: "Full-stack AI products, end to end", body: [about[2], about[3]], tags: ["LLMs", "RAG", "Multi-agent", "APIs"] }, -W / 2 + 0.5, 8, "right", { w: 3.8, h: 2.2 });
    b.board(1, { id: "exploring", kicker: "Exploring next", title: "What I am learning and building toward", bullets: [...exploring] }, W / 2 - 0.5, 8, "left", { w: 3.8, h: 2.2 });
    b.board(1, { id: "resume", kicker: "Résumé", title: "Take the full résumé with you", body: ["One page with roles, research, education and the complete stack."], links: [{ label: "View résumé", href: "/resume" }, { label: "Quick portfolio", href: "/portfolio" }] }, W / 2 - 0.5, 13.5, "left", { w: 3.4, h: 2 });
    b.place(1, kit.piano(), -3.8, 14, "right");
    b.place(1, kit.beanbag(), -3.5, 4);
    b.place(1, kit.beanbag(), -1.8, 3.2);
    b.place(1, kit.pingPong(), 1.6, 4.2, "left");
    b.place(1, kit.plant(1), -W / 2 + 0.7, D - 4.5);
    return b.finish();
  }

  if (id === "learning") {
    const b = createBuilder(landmark, style, [
      { name: "Degrees Hall", sub: "", height: 4.6 },
      { name: "Certification Library", sub: "", height: 4.6 },
      { name: "Hall of Recognition", sub: "", height: 4.6 },
    ], null);
    const { kit, W, D } = b;
    education.forEach((e, i) => {
      b.board(0, { id: `degree-${i}`, kicker: e.status ?? "Degree", title: e.degree, meta: `${e.institution} · ${e.period}`, body: [e.detail ?? ""], tags: [e.status ?? "Graduated", "Bahria University"] }, i === 0 ? -5 : 5, 8.5, "out", { w: 4.4, h: 2.6 });
      b.place(0, kit.plinth(), i === 0 ? -8.6 : 8.6, 6.2);
    });
    for (const u of [-6.5, 6.5]) {
      b.place(0, kit.table(2.6, 1.2), u, 14);
      for (const du of [-0.7, 0.7]) {
        b.place(0, kit.chair(), u + du, 13, "in");
        b.place(0, kit.chair(), u + du, 15, "out");
      }
    }
    b.place(0, kit.shelf(3, 2.6), -W / 2 + 0.5, 17, "right");
    b.place(0, kit.shelf(3, 2.6), W / 2 - 0.5, 17, "left");
    b.kiosk(0, "learning", 4, 2.6);
    b.book(0, 0, -6.5, 14, collected(0), 1.05);
    // Library.
    certifications.forEach((c, i) => b.board(1, { id: `cert-${i}`, kicker: "Certification", title: c.title, meta: c.issuer ?? "Professional certification", tags: ["Generative AI", "Agentic AI", "Data Science"].slice(i, i + 1) }, (i - 1) * 6.4, 6.5, "out", { w: 4, h: 2.2 }));
    for (const v of [11, 14.5]) for (const u of [-7, -2.8, 2.8, 7]) b.place(1, kit.shelf(3, 2.4), u, v, v === 11 ? "out" : "in");
    b.book(1, 1, -4.9, 12.75, collected(1), 1.2);
    b.book(1, 2, 7, 17.5, collected(2), 1.0);
    b.place(1, kit.sofa(2.2), -7, 18.5, "right");
    b.place(1, kit.plant(1.1), W / 2 - 0.8, D - 0.9);
    // Recognition.
    achievements.forEach((a, i) => b.board(2, { id: `award-${i}`, kicker: a.category, title: a.title, meta: a.context, image: a.photo?.src }, -7.8 + i * 5.2, 6.5, "out", { w: 4.4, h: 2.5 }));
    hackathons.forEach((hk, i) => b.board(2, { id: `hack-${i}`, kicker: `Hackathon · ${hk.date}`, title: hk.name, meta: hk.result, body: [hk.summary], tags: hk.tags }, i === 0 ? -6 : 6, 13, "out", { w: 4.6, h: 2.6 }));
    b.book(2, 3, 0, 13, collected(3), 1.1);
    b.book(2, 4, -9.5, 18.5, collected(4), 1.1);
    b.book(2, 5, 9.5, 2.5, collected(5), 1.1);
    void D;
    return b.finish();
  }

  if (id === "experience") {
    const roles = [...experience].reverse();
    const b = createBuilder(landmark, style, [
      { name: "Career Lobby", sub: "", height: 4.6 },
      ...roles.map((role) => ({ name: short(role.role.split(" — ")[0], 22), sub: role.company, height: 4.4 })),
    ], null);
    const { kit, W } = b;
    roles.forEach((role, i) => b.board(0, { id: `timeline-${i}`, kicker: `${role.start} – ${role.end}`, title: role.role, meta: role.company, tags: role.tags.slice(0, 3) }, -7.2 + i * 4.8, 10, "out", { w: 4.2, h: 2.2 }));
    b.place(0, kit.counter(3.2), -5.5, 4.5, "right");
    b.place(0, kit.sofa(2.4), 5.5, 4, "left");
    b.place(0, kit.plant(1.2), W / 2 - 0.8, 1);
    b.kiosk(0, "experience", -2.6, 2.4);
    roles.forEach((role, i) => {
      const level = i + 1;
      b.board(level, { id: `role-${i}`, kicker: `${role.start} – ${role.end} · ${role.location}`, title: role.role, meta: role.company, bullets: role.highlights, tags: role.tags }, 0, 7.5, "out", { w: 5.2, h: 3 });
      const classroom = /instructor|teach/i.test(role.role);
      if (classroom) {
        b.place(level, kit.whiteboard(3), -6, 6.5, "out");
        for (const v of [10.5, 13]) for (const u of [-7.5, -4.5, 4.5, 7.5]) b.place(level, kit.desk(1.4), u, v, "out");
        b.activityAt(level, classroomQuiz, kit.kiosk(), 6, 4, "out");
      } else {
        for (const u of [-6.5, 6.5]) for (const v of [11, 14]) {
          b.place(level, kit.desk(1.6), u - 0.9, v, "out");
          b.place(level, kit.desk(1.6), u + 0.9, v, "out");
          b.place(level, kit.chair(), u - 0.9, v + 0.75, "out");
          b.place(level, kit.chair(), u + 0.9, v + 0.75, "out");
        }
        b.place(level, kit.table(2.6, 1.2), -6.5, 4.6);
        if (role.current && !classroom) b.activityAt(level, typing, kit.desk(1.6), 6.5, 4.6, "out", "Play: Ship it typing sprint");
      }
      b.place(level, kit.plant(1), W / 2 - 0.8, 1);
      b.place(level, kit.plant(1), -W / 2 + 0.8, 1);
    });
    return b.finish();
  }

  if (id === "projects") {
    const b = createBuilder(landmark, style, [
      { name: "GitHub Wall", sub: "", height: 5 },
      { name: "AI Lab", sub: "", height: 4.6 },
      { name: "Showcase", sub: "", height: 4.6 },
      { name: "Sky Deck", sub: "", height: 4, y: 50.6, open: true, exterior: true, rect: { u0: -7, u1: 7, v0: 4, v1: 18 } },
    ], { u: 0, v: 11 });
    const { kit, W } = b;
    const repos = context.repos.slice(0, 6);
    const slots: [number, number, "right" | "left"][] = [[-W / 2 + 0.6, 6, "right"], [-W / 2 + 0.6, 11.5, "right"], [-W / 2 + 0.6, 17, "right"], [W / 2 - 0.6, 6, "left"], [W / 2 - 0.6, 11.5, "left"], [W / 2 - 0.6, 17, "left"]];
    if (repos.length) {
      repos.forEach((repo, i) => {
        const [u, v, facing] = slots[i];
        b.board(0, { id: `repo-${repo.name}`, kicker: repo.language ?? "Repository", title: repo.name, meta: `★ ${repo.stars} · ${repo.forks} forks`, body: [repo.description ?? "Public repository."], links: [{ label: "Open on GitHub", href: repo.url }] }, u, v, facing, { w: 3.6, h: 2.1 });
      });
    } else {
      b.board(0, { id: "repos", kicker: "Open source", title: "Public repositories", body: ["Browse every public repository, with language, stars and recent activity."], links: [{ label: "Browse repositories", href: "/projects" }, { label: "GitHub profile", href: personal.github }] }, slots[1][0], slots[1][1], "right", { w: 3.6, h: 2.1 });
    }
    b.place(0, kit.hologram(style.accent), -4.5, 3.5);
    b.kiosk(0, "projects", 4.5, 2.6);
    // AI Lab: one station per area of expertise.
    expertise.forEach((area, i) => {
      const [u, v, facing] = slots[i];
      b.board(1, { id: `lab-${i}`, kicker: "Lab station", title: area.title, bullets: [...area.items] }, u, v, facing, { w: 3.6, h: 2.1 });
    });
    for (const u of [-4.2, 4.2]) b.place(1, kit.server(), u, 19.5, "out");
    b.place(1, kit.labBench(3), 0, 19.6, "out");
    b.place(1, kit.robotArm(), -4.5, 4);
    b.place(1, kit.printer(), 4.5, 4);
    // Showcase.
    hackathons.forEach((hk, i) => b.board(2, { id: `showcase-${i}`, kicker: `Built in a weekend · ${hk.date}`, title: hk.name, meta: hk.result, body: [hk.summary], tags: hk.tags }, i === 0 ? -W / 2 + 0.6 : W / 2 - 0.6, 9, i === 0 ? "right" : "left", { w: 4.2, h: 2.4 }));
    b.activityAt(2, stackQuiz(context.repos), kit.kiosk(), -4.5, 18.5, "out");
    b.place(2, kit.hologram("#9b8cff"), 4.5, 17.5);
    b.place(2, kit.beanbag(), -5, 4);
    b.place(2, kit.beanbag(), -3.5, 3.4);
    // Roof.
    b.activityAt(3, "observe", kit.binoculars(), -5.5, 16.2, "out");
    b.activityAt(3, "observe", kit.binoculars(), 5.5, 5.8, "in");
    b.place(3, kit.sofa(2.2), -5, 6.5, "right");
    b.place(3, kit.plant(1.3), 6, 16.8);
    return b.finish();
  }

  if (id === "research") {
    const b = createBuilder(landmark, style, [
      { name: "Publications Gallery", sub: "", height: 4.6 },
      { name: "Evaluation Lab", sub: "", height: 4.6 },
      { name: "Observatory", sub: "", height: 5 },
    ], null);
    const { kit, W } = b;
    research.forEach((paper, i) => b.board(0, { id: `paper-${i}`, kicker: paper.status ?? "Paper", title: paper.title, meta: paper.area, body: [paper.description], tags: paper.topics, links: paper.href ? [{ label: "Read the paper", href: paper.href }] : undefined }, -7.8 + i * 5.2, 9, "out", { w: 4.6, h: 2.8 }));
    for (const u of [-6, 0, 6]) b.place(0, kit.sofa(2), u, 14.5, "out");
    b.kiosk(0, "research", 4, 2.6);
    b.place(0, kit.plant(1.2), -W / 2 + 0.8, 1);
    b.board(1, { id: "ragas", kicker: universityPolicyEvaluation.metrics + " evaluation", title: `${universityPolicyEvaluation.method} vs ${universityPolicyEvaluation.comparator.toLowerCase()}`, stat: { value: `+${universityPolicyEvaluation.averageGain}`, label: `average gain across ${universityPolicyEvaluation.metrics} metrics` } }, 0, 7.5, "out", { w: 5, h: 2.9 });
    for (const v of [12.5, 16]) for (const u of [-6, 6]) b.place(1, kit.labBench(3.4), u, v, "out");
    b.place(1, kit.server(), -W / 2 + 0.8, 19);
    b.place(1, kit.server(), -W / 2 + 1.6, 19);
    b.activityAt(1, paperQuiz, kit.kiosk(), 6.5, 4, "out");
    b.activityAt(2, "observe", kit.telescope(), 0, 7, "out", "Look through the telescope");
    b.board(2, { id: "topics", kicker: "Research themes", title: "Where the work goes next", bullets: Array.from(new Set(research.flatMap((p) => p.topics))).slice(0, 8) }, -W / 2 + 0.6, 12, "right", { w: 4, h: 2.4 });
    for (const [u, v] of [[4, 13], [5.6, 14.2], [3.4, 15]]) b.place(2, kit.beanbag(), u, v);
    return b.finish();
  }

  if (id === "skills") {
    const b = createBuilder(landmark, style, [
      { name: "Workshop", sub: "", height: 6 },
      { name: "Mezzanine Studio", sub: "", height: 4 },
    ], null);
    const { kit, W, D } = b;
    const spots: [number, number][] = [[-6.5, 8], [0, 8], [6.5, 8], [-6.5, 15], [0, 15], [6.5, 15], [-6.5, 22]];
    skillCategories.forEach((category, i) => {
      const list = skills.filter((s) => s.category === category).map((s) => s.name);
      const [u, v] = spots[i];
      b.board(0, { id: `skill-${i}`, kicker: `${list.length} tools`, title: category, tags: list }, u, v, "out", { w: 4, h: 2.2 });
    });
    b.place(0, kit.workbench(2.6), 6.5, 21.5, "out");
    b.place(0, kit.robotArm(), 5.4, 21.5);
    b.place(0, kit.printer(), 3.4, 22.5);
    b.place(0, kit.printer(), -3.2, 22.5);
    b.kiosk(0, "skills", 6.5, 3);
    b.activityAt(0, memory, kit.kiosk(), -6.5, 3, "out");
    b.board(1, { id: "toolbox", kicker: "Toolbox", title: "Tools & methods behind the work", stat: { value: String(skills.length), label: `tools across ${skillCategories.length} disciplines` } }, 0, 8, "out", { w: 4.4, h: 2.4 });
    b.place(1, kit.pingPong(), -5, 15, "left");
    b.place(1, kit.sofa(2.4), 5.5, 14, "left");
    b.place(1, kit.beanbag(), 3.2, 13);
    b.place(1, kit.plant(1.2), W / 2 - 0.8, 1);
    void D;
    return b.finish();
  }

  // Communication Tower.
  const b = createBuilder(landmark, style, [
    { name: "Signal Lobby", sub: "", height: 6 },
    { name: "Sky Pod", sub: "", height: 4.4, y: 51, rect: { u0: -5, u1: 5, v0: 2, v1: 12 } },
  ], { u: 0, v: 10.3 });
  const { kit, W } = b;
  b.board(0, { id: "contact-card", kicker: "Get in touch", title: personal.email, meta: personal.location, body: ["Open to AI engineering roles, research collaborations and freelance builds."], links: [{ label: "Email", href: `mailto:${personal.email}` }, { label: "LinkedIn", href: personal.linkedin }, { label: "GitHub", href: personal.github }] }, -W / 2 + 0.5, 5.5, "right", { w: 3.6, h: 2.2 });
  b.board(0, { id: "focus", kicker: "Let's talk about", title: "What I can help with", bullets: [...personal.focus, "Voice AI agents", "Production RAG"] }, W / 2 - 0.5, 5.5, "left", { w: 3.6, h: 2.2 });
  b.kiosk(0, "contact", 0, 4.6);
  b.place(0, kit.plant(1.3), -W / 2 + 0.8, 1);
  b.place(0, kit.plant(1.3), W / 2 - 0.8, 1);
  b.activityAt(1, "observe", kit.binoculars(), -3.4, 3.2, "in");
  b.activityAt(1, "observe", kit.binoculars(), 3.4, 3.2, "in");
  b.place(1, kit.dish(), 3.3, 9.6);
  b.kiosk(1, "contact", -3.6, 9.4, "right");
  b.place(1, kit.sofa(2.2), 0, 6.4, "out");
  return b.finish();
}
