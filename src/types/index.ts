export type DiagramNode = {
  id: string;
  label: string;
  /** Short explanation shown when the node is selected. */
  detail?: string;
};

/**
 * A diagram is a list of stages. Each stage holds one or more nodes that run
 * in parallel. Consecutive stages are connected automatically:
 * - same number of parallel nodes -> lane to lane
 * - otherwise -> fan-out / fan-in
 */
export type Diagram = {
  stages: DiagramNode[][];
};

export type ProjectDomain =
  "Generative AI" | "Agentic AI" | "RAG" | "NLP" | "Machine Learning" | "Automation";

export type ProjectVisual = "email" | "voice" | "rag" | "ensemble";

export type Project = {
  slug: string;
  number: string;
  title: string;
  category: string;
  summary: string;
  tags: string[];
  domains: ProjectDomain[];
  visual: ProjectVisual;
  featured: boolean;
  /** A real award the project received. */
  award?: string;
  /** Visible note that frames the scope of the project honestly. */
  note?: string;
  problem: string;
  solution: string;
  architecture: Diagram;
  implementation: { title: string; body: string }[];
  /** What the system does (capabilities). */
  features: string[];
  technologies: string[];
  /** What Umar personally built, from his CV. */
  contribution: string[];
  considerations: string[];
  /** Scan-friendly facts: role, timeline, team size, status. Shown when present. */
  meta?: { label: string; value: string }[];
  /** How the system was evaluated — metrics, method, findings. Shown when present. */
  evaluation?: { title: string; body: string }[];
  /** Only verified, documented results. */
  results?: { value: string; label: string }[];
  screenshots?: { src: string; alt: string }[];
  links?: { label: string; href: string }[];
};

export type Experience = {
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  highlights: string[];
  tags: string[];
};

export type SkillCategory =
  "AI / ML" | "GenAI" | "Agents" | "Backend" | "Frontend" | "Data" | "Cloud & Tools";

export type Research = {
  title: string;
  area: string;
  description: string;
  topics: string[];
  /** e.g. "Under review". Omit when there is nothing to state. */
  status?: string;
  href?: string;
};

export type Education = {
  degree: string;
  institution: string;
  period: string;
  status?: string;
  detail?: string;
};

export type Achievement = {
  title: string;
  context: string;
  category: "Academic" | "Hackathon" | "Internship";
  /** Optional photo of the award being received. */
  photo?: { src: string; alt: string; width: number; height: number };
};

export type Certification = {
  title: string;
  issuer?: string;
  date?: string;
  href?: string;
};

export type Hackathon = {
  name: string;
  date: string;
  result?: string;
  summary: string;
  tags: string[];
};

export type Workshop = {
  title: string;
  role: string;
  organisation: string;
  date: string;
  highlights: string[];
};
