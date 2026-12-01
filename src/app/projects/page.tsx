import type { Metadata } from "next";
import { ProjectGrid } from "@/components/projects/project-grid";
import { Container } from "@/components/ui/container";
import { projects } from "@/data/projects";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "AI engineering projects by Muhammad Umar Tariq: LLM-powered email automation, voice AI agents, RAG conversational systems, and NLP deep learning.",
  alternates: { canonical: "/projects" },
};

export default function ProjectsPage() {
  return (
    <div className="pt-28 pb-24 sm:pt-36">
      <Container>
        <p className="label flex items-center gap-2.5">
          <span className="text-accent">Work</span>
          <span aria-hidden className="text-fg-subtle/60">
            /
          </span>
          {projects.length} case studies
        </p>
        <h1 className="display-heading mt-4 text-4xl text-fg sm:text-6xl">Projects</h1>
        <p className="mt-4 mb-12 max-w-2xl text-base leading-relaxed text-pretty text-fg-muted sm:text-lg">
          AI systems, research projects, and intelligent applications — each with its architecture,
          implementation approach, and the engineering decisions behind it.
        </p>
        <ProjectGrid projects={projects} />
      </Container>
    </div>
  );
}
