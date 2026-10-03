import type { SkillCategory } from "@/types";

export const skillCategories: SkillCategory[] = [
  "AI / ML",
  "GenAI",
  "Agents",
  "Backend",
  "Frontend",
  "Data",
  "Cloud & Tools",
];

export const skills: { name: string; category: SkillCategory }[] = [
  { name: "Python", category: "AI / ML" },
  { name: "PyTorch", category: "AI / ML" },
  { name: "TensorFlow", category: "AI / ML" },
  { name: "Scikit-learn", category: "AI / ML" },
  { name: "Machine Learning", category: "AI / ML" },
  { name: "Deep Learning", category: "AI / ML" },
  { name: "Transformers", category: "AI / ML" },
  { name: "NLP", category: "AI / ML" },
  { name: "Computer Vision", category: "AI / ML" },
  { name: "Feature Engineering", category: "AI / ML" },

  { name: "LLMs", category: "GenAI" },
  { name: "RAG", category: "GenAI" },
  { name: "Embeddings", category: "GenAI" },
  { name: "Prompt Engineering", category: "GenAI" },
  { name: "Fine-Tuning", category: "GenAI" },

  { name: "AI Agents", category: "Agents" },
  { name: "LangChain", category: "Agents" },
  { name: "LangGraph", category: "Agents" },
  { name: "Model Context Protocol", category: "Agents" },
  { name: "OpenAI Agents SDK", category: "Agents" },
  { name: "Tool Calling", category: "Agents" },
  { name: "Multi-Step Reasoning", category: "Agents" },
  { name: "n8n", category: "Agents" },

  { name: "FastAPI", category: "Backend" },
  { name: "Django", category: "Backend" },
  { name: "Flask", category: "Backend" },
  { name: "Node.js", category: "Backend" },
  { name: "REST APIs", category: "Backend" },
  { name: "API Integration", category: "Backend" },

  { name: "React", category: "Frontend" },
  { name: "Next.js", category: "Frontend" },
  { name: "Flutter", category: "Frontend" },
  { name: "Streamlit", category: "Frontend" },

  { name: "PostgreSQL", category: "Data" },
  { name: "MongoDB", category: "Data" },
  { name: "SQL", category: "Data" },
  { name: "EDA", category: "Data" },
  { name: "Power BI", category: "Data" },
  { name: "FAISS (Vector Search)", category: "Data" },

  { name: "Docker", category: "Cloud & Tools" },
  { name: "AWS", category: "Cloud & Tools" },
  { name: "Hugging Face Hub", category: "Cloud & Tools" },
  { name: "Vercel", category: "Cloud & Tools" },
  { name: "CI/CD", category: "Cloud & Tools" },
  { name: "Model Deployment", category: "Cloud & Tools" },
  { name: "Git & GitHub", category: "Cloud & Tools" },
  { name: "Postman", category: "Cloud & Tools" },
  { name: "Linux", category: "Cloud & Tools" },
];
