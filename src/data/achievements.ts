import type { Achievement, Hackathon, Workshop } from "@/types";

export const achievements: Achievement[] = [
  {
    title: "2nd Position",
    context: "Final Year Project Competition, Bahria University",
    category: "Academic",
    photo: {
      src: "/images/recognition/fyp-second-position.jpg",
      alt: "Muhammad Umar Tariq receiving the Final Year Project Competition award at Bahria University",
      width: 1600,
      height: 900,
    },
  },
  {
    title: "Runner-up",
    context: "Codex Hackathon — Hard Coding Challenge",
    category: "Hackathon",
    photo: {
      src: "/images/recognition/codex-hackathon-runner-up.jpg",
      alt: "Runner-up certificate for the hard-level coding competition being presented on stage at the IEEE event",
      width: 1086,
      height: 1448,
    },
  },
  {
    title: "Certificate of Appreciation",
    context: "Bahria University — GPA 3.84, Fall 2024",
    category: "Academic",
    photo: {
      src: "/images/recognition/appreciation-day-bahria.jpg",
      alt: "Muhammad Umar Tariq receiving a certificate on stage at Bahria University Lahore Campus Appreciation Day",
      width: 1220,
      height: 630,
    },
  },
  {
    title: "Best Intern",
    context: "Sapphire Technologies, 2024",
    category: "Internship",
    photo: {
      src: "/images/recognition/best-intern-sapphire.jpg",
      alt: "Muhammad Umar Tariq receiving the Best Intern certificate at Sapphire Technologies",
      width: 1200,
      height: 1600,
    },
  },
];

export const hackathons: Hackathon[] = [
  {
    name: "Generative AI Hackathon — UETIANS x PakAngels",
    date: "Mar 2025",
    result: "Top Performer · 100+ teams",
    summary:
      "Built a sentiment-aware dream interpretation chatbot using Groq-hosted LLMs, a FAISS vector store, and a Gradio UI.",
    tags: ["Groq LLMs", "FAISS", "RAG", "Gradio"],
  },
  {
    name: "Infyma AI Hackathon",
    date: "Mar 2025",
    summary:
      "Developed a diabetic retinopathy detection pipeline using a hybrid CNN-ViT architecture, reaching >86% accuracy across five severity grades, with model attention visualized using Grad-CAM.",
    tags: ["Computer Vision", "CNN-ViT", "Grad-CAM"],
  },
];

export const workshops: Workshop[] = [
  {
    title: "Kickstart Your Machine Learning Journey",
    role: "Workshop Facilitator",
    organisation: "Bahria University, Lahore",
    date: "Aug 2025",
    highlights: [
      "Delivered a 2-hour hands-on workshop to students with foundational Python and ML knowledge.",
      "Led practical sessions on core machine learning concepts and guided participants through building their first ML models.",
    ],
  },
];
