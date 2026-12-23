import { education } from "@/data/education";
import { experience } from "@/data/experience";
import { personal, expertise } from "@/data/personal";
import { research } from "@/data/research";
import { skills, skillCategories } from "@/data/skills";
import { achievements } from "@/data/achievements";
import { landmarks } from "./layout";

export type Chapter = {
  title: string;
  /** What to do next, shown in the tracker. */
  objective: string;
  /** Story beat keys that complete the chapter; a trailing * matches a prefix. */
  match: string[];
  /** Where the waypoint beam stands. */
  at: { x: number; z: number };
  color: string;
  /** Narration shown when the chapter is completed. */
  story: string[];
};

const door = (id: string) => {
  const l = landmarks.find((m) => m.id === id)!;
  return { at: { x: l.door.x, z: l.door.z }, color: l.accent };
};
const bs = education.find((e) => e.degree.startsWith("BS")) ?? education[education.length - 1];
const ms = education.find((e) => e.degree.startsWith("MS")) ?? education[0];
const chronological = [...experience].reverse();
const first = chronological[0];
const intern = experience.find((e) => /intern/i.test(e.role) && !/full/i.test(e.role));
const now = experience.find((e) => e.current && !/instructor/i.test(e.role)) ?? experience[0];
const published = research.filter((r) => r.status && !/review/i.test(r.status));
const bestIntern = achievements.find((a) => /intern/i.test(a.title));

export const chapters: Chapter[] = [
  {
    title: "Arrival",
    objective: "Walk into the Welcome Center by the water.",
    match: ["enter:about"],
    ...door("about"),
    story: [
      `Welcome to the city of ${personal.name}, an ${personal.role} from ${personal.location.split(",")[0]}.`,
      "Every building here is a chapter of the journey. Follow the light beam and the story will unfold, one stop at a time.",
    ],
  },
  {
    title: "Where it all began",
    objective: "In the Academy & Library, read the board for the Computer Science degree.",
    match: [`exhibit:degree-${education.indexOf(bs)}`, "exhibit:degree-*"],
    ...door("learning"),
    story: [
      `It started with a ${bs.degree} at ${bs.institution} (${bs.period}), finished with a ${bs.detail ?? "strong record"}.`,
      `Curiosity about how machines learn grew into a ${ms.degree}, now in progress, ${ms.detail ? `holding a ${ms.detail}` : "alongside full-time work"}.`,
    ],
  },
  {
    title: "First production code",
    objective: `Take the Career HQ elevator to the ${first.role} floor.`,
    match: ["level:experience:1"],
    ...door("experience"),
    story: [
      `${first.start}: the first real job, ${first.role} at ${first.company}. Real users, real deadlines, real bugs.`,
      bestIntern ? `It ended with a ${bestIntern.title} award, the first sign that shipping was going to be the thing.` : "Shipping became a habit.",
    ],
  },
  {
    title: "Turning to AI",
    objective: intern ? `Ride up to the ${intern.company} floor at Career HQ.` : "Explore the next Career HQ floor.",
    match: ["level:experience:2"],
    ...door("experience"),
    story: [
      intern ? `${intern.start}: an ${intern.role} role at ${intern.company}. Models, data pipelines and FastAPI services replaced CRUD screens.` : "Machine learning took over.",
      "From here on, every project had a model at its heart.",
    ],
  },
  {
    title: "Into research",
    objective: "Read one of the papers in the Research Institute.",
    match: ["exhibit:paper-*"],
    ...door("research"),
    story: [
      `Questions turned into papers: ${published.length} accepted at IEEE venues, with more under review.`,
      `The flagship: agentic hybrid RAG, measured with RAGAS, beating dense-only retrieval.`,
    ],
  },
  {
    title: "Building with agents",
    objective: "Ride the Innovation Tower elevator up to the AI Lab.",
    match: ["level:projects:1"],
    ...door("projects"),
    story: [
      `The work today lives across ${expertise.length} areas: ${expertise.map((e) => e.title).slice(0, 4).join(", ")} and more.`,
      "Voice agents, multi-step LangGraph workflows and production RAG systems, built end to end.",
    ],
  },
  {
    title: "The toolbox",
    objective: "Step inside the Tech Makerspace.",
    match: ["enter:skills"],
    ...door("skills"),
    story: [
      `${skills.length} tools across ${skillCategories.length} disciplines, from model training to cloud deployment.`,
      "Each workbench in here is one discipline. Try the Stack Match game while you are here.",
    ],
  },
  {
    title: "Today",
    objective: `Reach the top floor of Career HQ: ${now.role}.`,
    match: [`level:experience:${experience.length}`],
    ...door("experience"),
    story: [
      `${now.start} to now: ${now.role} at ${now.company}.`,
      now.highlights[0] ?? "Building AI products that people actually use.",
    ],
  },
  {
    title: "A break by the sea",
    objective: "Head down to Sunset Beach: build a sandcastle, find a seashell or play volleyball.",
    match: ["beach", "volley"],
    at: { x: -95.5, z: 84 },
    color: "#ffb347",
    story: [
      "Good engineering needs rest too. The best ideas often arrive on a walk by the water.",
      "The city is yours to explore: drive a car, ride a bike, sit on a bench and watch the sunset.",
    ],
  },
  {
    title: "Let's build something",
    objective: "Use the contact kiosk in the Communication Tower.",
    match: ["panel:contact", "exhibit:contact-card", "enter:contact"],
    ...door("contact"),
    story: [
      `That is the story so far. The next chapter could be yours: ${personal.firstName} is open to AI engineering roles, research collaborations and freelance builds.`,
      `Reach out at ${personal.email}.`,
    ],
  },
];

export const matches = (chapter: Chapter, key: string) =>
  chapter.match.some((m) => (m.endsWith("*") ? key.startsWith(m.slice(0, -1)) : key === m));
