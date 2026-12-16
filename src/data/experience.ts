import type { Experience } from "@/types";

export const experience: Experience[] = [
  {
    role: "AI Engineer",
    company: "Ran AI Pvt. Ltd.",
    location: "Lahore, Pakistan",
    start: "Aug 2025",
    end: "Present",
    current: true,
    highlights: [
      "Built multiple end-to-end voice AI agents for Ran AI's product and shipped client-facing RAG chatbots and multi-step agent workflows with LangChain, LangGraph, and MCP.",
      "Build retrieval pipelines from document chunking and embedding through vector search and reranking, tuning for groundedness, relevance, latency, and cost.",
      "Build APIs in Django REST Framework and Node.js for React frontends, and deploy containerised services to AWS through CI/CD.",
      "Integrate models from AWS Bedrock, Azure OpenAI, and Google Vertex AI, selecting per use case based on accuracy, latency, and cost.",
    ],
    tags: ["Voice AI", "RAG", "LangGraph", "MCP", "AWS Bedrock", "Django REST", "AWS"],
  },
  {
    role: "Lab Instructor — Introduction to Data Science",
    company: "Bahria University",
    location: "Lahore, Pakistan",
    start: "Sep 2025",
    end: "Sep 2026",
    current: true,
    highlights: [
      "Taught lab sessions on Python, data preprocessing, visualisation, and Power BI to BSCS undergraduate cohorts.",
      "Guided students through hands-on machine learning projects and industry-relevant data science case studies.",
    ],
    tags: ["Python", "Data Science", "Power BI", "Machine Learning", "Teaching"],
  },
  {
    role: "AI / ML Intern",
    company: "Synctom",
    location: "Remote",
    start: "May 2025",
    end: "Jul 2025",
    current: false,
    highlights: [
      "Developed and evaluated machine learning models for predictive analytics, iterating on accuracy and latency.",
      "Engineered preprocessing pipelines and deployed trained models as REST services using FastAPI.",
    ],
    tags: ["Machine Learning", "Preprocessing", "FastAPI"],
  },
  {
    role: "Full Stack Developer",
    company: "Sapphire Technologies Pvt. Ltd.",
    location: "Lahore, Pakistan",
    start: "Jul 2024",
    end: "Dec 2024",
    current: false,
    highlights: [
      "Built full-stack web applications (React, Node.js, SQL) for internal business workflows.",
      "Recognised as Best Intern for consistent delivery quality.",
    ],
    tags: ["React", "Node.js", "SQL"],
  },
];

export function getChronologicalExperience() {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const order = (date: string) => {
    const [month, year] = date.split(" ");
    return Number(year) * 12 + months.indexOf(month);
  };
  return [...experience].sort((a, b) => order(a.start) - order(b.start));
}
