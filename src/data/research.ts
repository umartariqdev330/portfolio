import type { Research } from "@/types";

export const universityPolicyEvaluation = {
  comparator: "Dense-only retrieval",
  method: "Agentic hybrid RAG",
  averageGain: 0.17,
  metrics: "RAGAS",
} as const;

// Add `href` only when a real publication URL exists.
export const research: Research[] = [
  {
    title:
      "An Agentic Hybrid RAG Framework for Intelligent University Policy Navigation: A Multi-LLM Comparative Study with RAGAS Evaluation",
    area: "Agentic AI · RAG",
    description:
      `Proposes an agentic, hybrid retrieval-augmented generation framework for navigating university policy documents across multiple LLMs. Outperformed ${universityPolicyEvaluation.comparator.toLowerCase()} by ${universityPolicyEvaluation.averageGain} points on average across ${universityPolicyEvaluation.metrics} metrics.`,
    topics: ["Agentic RAG", "Hybrid Retrieval", "Multi-LLM", "RAGAS"],
    status: "IEEE IBCAST 2026",
  },
  {
    title:
      "Spot-Energy-Aware Check-pointing for Reliable and Cost-Efficient Cloud-Based LLM Fine-Tuning",
    area: "LLM Systems · Cloud Computing",
    description:
      "Studies checkpointing strategies for LLM fine-tuning on interruptible cloud spot instances, balancing preemption resilience against compute cost and energy overhead.",
    topics: ["LLM Fine-Tuning", "Checkpointing", "Spot Instances", "Cloud"],
    status: "IEEE ICECE 2025",
  },
  {
    title: "ML-Powered Intrusion Detection Framework for Secure Wireless Sensor Networks",
    area: "Machine Learning · Network Security",
    description:
      "Applies machine learning to detect malicious activity in resource-constrained wireless sensor networks, keeping classification practical under tight energy, memory, and compute budgets.",
    topics: ["Intrusion Detection", "Classification", "WSN", "Security"],
    status: "IEEE ICOSST 2025",
  },
  {
    title: "Hybrid AI-Based Software Framework for Early Detection and Monitoring of Depression",
    area: "NLP · Deep Learning",
    description:
      "A hybrid AI-based software framework for early detection and monitoring of depression from text, combining classical machine learning and deep learning models.",
    topics: ["Hybrid AI", "Depression Detection", "NLP", "BiLSTM"],
    status: "Under review",
  },
];
