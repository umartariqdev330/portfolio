export const campusWorldScale = 4.5;

export const locations = [
  {
    id: "about",
    name: "Welcome Pavilion",
    section: "About",
    location: [0, 2.75],
    height: 2.05,
    description: "Meet Umar and see what he works on.",
    color: "#c7994e",
  },
  {
    id: "projects",
    name: "AI Innovation Center",
    section: "Projects",
    location: [-5.65, -3.45],
    height: 2.76,
    description: "Explore AI, voice, and software projects.",
    color: "#507c6b",
  },
  {
    id: "research",
    name: "Research Lab",
    section: "Research",
    location: [-0.5, -3.65],
    height: 2.95,
    description: "Read papers on agentic RAG, NLP, and LLM fine-tuning.",
    color: "#789899",
  },
  {
    id: "experience",
    name: "Professional Office",
    section: "Experience",
    location: [5.25, -3.5],
    height: 3.38,
    description: "See Umar’s engineering and teaching experience.",
    color: "#ac775a",
  },
  {
    id: "learning",
    name: "Learning Center",
    section: "Education",
    location: [5.85, 0.65],
    height: 2.45,
    description: "Browse degrees, certifications, and recognition.",
    color: "#9c7650",
  },
  {
    id: "skills",
    name: "Technology Workshop",
    section: "Skills",
    location: [-5.8, 0.8],
    height: 2.46,
    description: "Explore the tools and methods behind the work.",
    color: "#7a8970",
  },
  {
    id: "contact",
    name: "Communication Tower",
    section: "Contact",
    location: [3.35, 4.15],
    height: 2.4,
    description: "Get in touch about roles, research, or a project.",
    color: "#a76247",
  },
] as const;

export type LocationId = (typeof locations)[number]["id"];

const oldSections: Record<string, LocationId> = {
  hero: "about",
  work: "projects",
  github: "projects",
  education: "learning",
  achievements: "learning",
  expertise: "skills",
  approach: "skills",
  exploring: "skills",
};

export function locationFromHash(hash: string) {
  const id = hash.slice(1);
  return (
    locations.find((location) => location.id === id)?.id ??
    (Object.hasOwn(oldSections, id) ? oldSections[id] : null)
  );
}

export const quickSections: Record<LocationId, string> = {
  about: "about",
  projects: "work",
  research: "research",
  experience: "experience",
  learning: "education",
  skills: "skills",
  contact: "contact",
};
