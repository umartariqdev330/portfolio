import type { Diagram } from "@/types";

export const personal = {
  name: "Muhammad Umar Tariq",
  firstName: "Umar",
  role: "AI Engineer",
  headline: "AI Engineer · Generative AI, LLMs & Agentic Systems",
  intro:
    "AI Engineer building and deploying production RAG, voice AI, and multi-agent applications with FastAPI, Django, LangGraph, and AWS.",
  location: "Lahore, Pakistan",
  email: "umartariq.dev@gmail.com",
  github: "https://github.com/umartariqdev330",
  linkedin: "https://www.linkedin.com/in/umartariqdev/",
  currentRole: { title: "AI Engineer", company: "Ran AI Pvt. Ltd." },
  focus: ["Generative AI", "Agentic AI", "RAG", "Automation"],
  resumePath: "/resume/Muhammad-Umar-Tariq-Resume.pdf",
  portrait: "/images/muhammad-umar-tariq.jpg",
  seoDescription:
    "Muhammad Umar Tariq is an AI Engineer specializing in Generative AI, Agentic AI, RAG, NLP, intelligent automation, and production AI systems.",
} as const;

export const about = [
  "I am an AI Engineer focused on building practical AI systems using Generative AI, Agentic AI, RAG, NLP, and intelligent automation.",
  "I work on production-oriented AI solutions including AI agents, conversational systems, automation workflows, retrieval-based systems, and backend APIs. Alongside industry work, I teach Introduction to Data Science at Bahria University and continue my academic work in Artificial Intelligence.",
  "I work as an AI product engineer and researcher: building full-stack AI products end to end — from LLM, RAG and multi-agent pipelines to the APIs, databases and interfaces around them — while publishing research on agentic RAG, LLM fine-tuning systems and NLP.",
  "My focus is turning modern AI technologies into reliable systems that solve real-world problems.",
];

export const expertise = [
  {
    title: "Generative AI",
    icon: "sparkles",
    items: ["LLM Applications", "Prompt Engineering", "Structured Outputs", "Function Calling"],
  },
  {
    title: "Agentic AI",
    icon: "workflow",
    items: [
      "AI Agents",
      "Multi-Agent Systems",
      "Tool Calling",
      "Workflow Automation",
      "Agent Orchestration",
      "LangChain · LangGraph · MCP",
    ],
  },
  {
    title: "RAG & NLP",
    icon: "search",
    items: [
      "Retrieval-Augmented Generation",
      "Embeddings",
      "Semantic Search",
      "Document Processing",
    ],
  },
  {
    title: "AI Automation",
    icon: "zap",
    items: ["Intelligent Workflows", "Email Automation", "Voice AI", "Conversational Systems"],
  },
  {
    title: "Machine Learning",
    icon: "brain",
    items: ["Deep Learning", "NLP", "Classification", "Ensemble Learning"],
  },
  {
    title: "AI Engineering",
    icon: "server",
    items: ["Python", "FastAPI", "Django", "REST APIs", "Databases", "Docker"],
  },
] as const;

export const exploring = [
  "Advanced RAG",
  "Agentic AI",
  "Multi-Agent Systems",
  "Voice AI",
  "AI Automation",
  "LLM Application Engineering",
  "Production AI Systems",
];

/** The system overview drawn in the hero. */
export const systemDiagram: Diagram = {
  stages: [
    [
      {
        id: "user",
        label: "User",
        detail: "A person or an upstream system with a task to complete.",
      },
    ],
    [
      {
        id: "system",
        label: "AI System",
        detail: "The application layer: routing, state, guardrails, and APIs.",
      },
    ],
    [
      {
        id: "llm",
        label: "LLM",
        detail: "Language models for reasoning, generation, and structured outputs.",
      },
      {
        id: "rag",
        label: "RAG",
        detail: "Retrieval that grounds answers in relevant documents and data.",
      },
      {
        id: "agents",
        label: "Agents",
        detail: "Agents that plan multi-step work and decide which tools to call.",
      },
    ],
    [
      {
        id: "tools",
        label: "Tools / APIs",
        detail: "Function calling into databases, services, and external APIs.",
      },
    ],
    [{ id: "auto", label: "Automation", detail: "The outcome: a workflow completed end to end." }],
  ],
};
