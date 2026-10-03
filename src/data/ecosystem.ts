import { experience } from "@/data/experience";
import { expertise } from "@/data/personal";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";

/*
 * Graph data for the two interactive 3D scenes (Expertise + Skills).
 * Every tooltip is derived from the portfolio data — the same facts also appear
 * as normal HTML on the page, so the 3D stays a visual supplement.
 */
export type GraphNode = { id: string; label: string; detail: string; group?: string };
export type Graph = { center: string; nodes: GraphNode[]; links: [string, string][] };

const itemsOf = (title: string) =>
  expertise.find((area) => area.title === title)?.items.join(" · ") ?? "";

export const expertiseGraph: Graph = {
  center: "AI Engineering",
  nodes: [
    { id: "genai", label: "Generative AI", detail: itemsOf("Generative AI") },
    { id: "agentic", label: "Agentic AI", detail: itemsOf("Agentic AI") },
    {
      id: "rag",
      label: "RAG",
      detail: "Retrieval-Augmented Generation · Embeddings · Semantic Search",
    },
    {
      id: "llms",
      label: "LLMs",
      detail: "LLM applications · Prompt engineering · Function calling",
    },
    {
      id: "nlp",
      label: "NLP",
      detail: "Text classification · Document processing · NLP pipelines",
    },
    { id: "dl", label: "Deep Learning", detail: itemsOf("Machine Learning") },
    { id: "automation", label: "Automation", detail: itemsOf("AI Automation") },
    { id: "fullstack", label: "Full Stack AI", detail: itemsOf("AI Engineering") },
  ],
  links: [
    ["genai", "llms"],
    ["genai", "rag"],
    ["rag", "llms"],
    ["agentic", "llms"],
    ["agentic", "automation"],
    ["nlp", "llms"],
    ["nlp", "dl"],
    ["rag", "nlp"],
    ["fullstack", "automation"],
    ["fullstack", "agentic"],
  ],
};

/** Where a technology appears in the portfolio's experience and projects. */
function usedIn(name: string) {
  // Whole-word match, so "RAG" doesn't match "storage".
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const word = new RegExp(`\\b${escaped}\\b`, "i");
  const mentions = (texts: string[]) => texts.some((text) => word.test(text));
  const places = [
    ...experience
      .filter((job) => mentions([...job.tags, ...job.highlights]))
      .map((job) => `${job.role.split(" — ")[0]} at ${job.company}`),
    ...projects.filter((project) => mentions(project.technologies)).map((project) => project.title),
  ];
  return [...new Set(places)].slice(0, 2);
}

const CONSTELLATION = [
  "Python",
  "PyTorch",
  "TensorFlow",
  "LLMs",
  "RAG",
  "LangChain",
  "LangGraph",
  "FastAPI",
  "Django",
  "React",
  "Next.js",
  "PostgreSQL",
  "Docker",
  "AWS",
];

export const technologyGraph: Graph = {
  center: "AI Engineering",
  nodes: CONSTELLATION.map((name) => {
    const category = skills.find((skill) => skill.name === name)?.category ?? "";
    const places = usedIn(name);
    return {
      id: name,
      label: name,
      group: category,
      detail: places.length ? `${category} · Used in ${places.join("; ")}` : category,
    };
  }),
  links: [
    ["Python", "PyTorch"],
    ["Python", "TensorFlow"],
    ["Python", "FastAPI"],
    ["LLMs", "RAG"],
    ["LLMs", "LangChain"],
    ["LangChain", "LangGraph"],
    ["RAG", "LangChain"],
    ["Django", "PostgreSQL"],
    ["React", "Next.js"],
    ["FastAPI", "Docker"],
    ["Docker", "AWS"],
  ],
};
