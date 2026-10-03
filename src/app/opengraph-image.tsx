import { renderOgImage, ogSize } from "@/lib/og";

export const alt = "Muhammad Umar Tariq — AI Engineer. Generative AI · Agents · RAG · Automation";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({
    eyebrow: "AI Engineer",
    title: "Muhammad Umar Tariq",
    subtitle: "Generative AI · Agents · RAG · Automation",
    pipeline: ["User", "LLM + RAG", "Agents", "Automation"],
  });
}
