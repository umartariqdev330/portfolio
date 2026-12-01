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
  { name: "NLP", category: "AI / ML" },
  { name: "Computer Vision", category: "AI / ML" },
  { name: "PyTorch", category: "AI / ML" },
  { name: "TensorFlow", category: "AI / ML" },
  { name: "Scikit-learn", category: "AI / ML" },
  { name: "Model Evaluation", category: "AI / ML" },

  { name: "RAG", category: "GenAI" },
  { name: "Embeddings", category: "GenAI" },
  { name: "Reranking", category: "GenAI" },
  { name: "RAGAS", category: "GenAI" },
  { name: "OpenAI API", category: "GenAI" },
  { name: "AWS Bedrock", category: "GenAI" },
  { name: "Azure OpenAI", category: "GenAI" },
  { name: "Google Vertex AI", category: "GenAI" },

  { name: "LangChain", category: "Agents" },
  { name: "LangGraph", category: "Agents" },
  { name: "MCP", category: "Agents" },
  { name: "Tool Calling", category: "Agents" },
  { name: "Retell AI", category: "Agents" },
  { name: "Vapi", category: "Agents" },
  { name: "ElevenLabs", category: "Agents" },
  { name: "Whisper (STT/TTS)", category: "Agents" },
  { name: "Telephony APIs", category: "Agents" },
  { name: "n8n", category: "Agents" },

  { name: "FastAPI", category: "Backend" },
  { name: "Django REST Framework", category: "Backend" },
  { name: "Node.js", category: "Backend" },
  { name: "REST APIs", category: "Backend" },
  { name: "Webhooks", category: "Backend" },

  { name: "React", category: "Frontend" },
  { name: "Next.js", category: "Frontend" },
  { name: "TypeScript", category: "Frontend" },
  { name: "Flutter", category: "Frontend" },

  { name: "PostgreSQL", category: "Data" },
  { name: "MongoDB", category: "Data" },
  { name: "FAISS", category: "Data" },
  { name: "Power BI", category: "Data" },

  { name: "AWS", category: "Cloud & Tools" },
  { name: "Docker", category: "Cloud & Tools" },
  { name: "CI/CD", category: "Cloud & Tools" },
  { name: "Git", category: "Cloud & Tools" },
  { name: "Hugging Face Spaces", category: "Cloud & Tools" },
];
