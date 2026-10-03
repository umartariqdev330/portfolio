import type { Research } from "@/types";

// Add `href` only when a real publication URL exists.
export const research: Research[] = [
  {
    title:
      "An Agentic Hybrid RAG Framework for Intelligent University Policy Navigation: A Multi-LLM Comparative Study with RAGAS Evaluation",
    area: "Agentic AI · RAG",
    description:
      "Proposes an agentic, hybrid retrieval-augmented generation framework for navigating university policy documents, compares multiple LLMs within it, and evaluates answer quality with the RAGAS framework.",
    topics: ["Agentic RAG", "Hybrid Retrieval", "Multi-LLM Comparison", "RAGAS"],
  },
  {
    title:
      "Spot-Energy-Aware Checkpointing for Reliable and Cost-Efficient Cloud-Based LLM Fine-Tuning",
    area: "LLM Systems · Cloud Computing",
    description:
      "Studies checkpointing for LLM fine-tuning on interruptible cloud spot instances. The aim is to decide when to save training state so that preemptions lose minimal progress, while accounting for the compute cost and energy overhead that frequent checkpointing introduces.",
    topics: ["LLM Fine-Tuning", "Checkpointing", "Spot Instances", "Energy Efficiency"],
  },
  {
    title: "Hybrid AI-Based Software Framework for Early Detection and Monitoring of Depression",
    area: "NLP · Deep Learning",
    description:
      "A hybrid AI-based software framework for the early detection and monitoring of depression, combining machine learning and deep learning techniques.",
    topics: ["Hybrid AI", "Depression Detection", "NLP", "Monitoring"],
    status: "Under review",
  },
  {
    title: "ML-Powered Intrusion Detection Framework for Secure Wireless Sensor Networks",
    area: "Machine Learning · Network Security",
    description:
      "Applies machine learning to identify malicious activity in wireless sensor networks, where nodes have tight energy, memory, and compute budgets. The work focuses on classifying network behaviour as normal or attack traffic while keeping detection practical for resource-constrained environments.",
    topics: ["Intrusion Detection", "Classification", "WSN", "Security"],
  },
];
