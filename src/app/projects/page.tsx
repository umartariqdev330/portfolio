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
    <div className="relative pt-32 pb-24 sm:pt-40">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-96" />
      <Container className="relative">
        <p className="label flex items-center gap-3">
          <span className="text-accent">Work</span>
          <span aria-hidden className="h-px w-8 bg-line-strong" />
          {projects.length} case studies
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-6xl">Projects</h1>
        <p className="mt-5 mb-12 max-w-2xl text-lg leading-relaxed text-pretty text-fg-muted">
          AI systems, research projects, and intelligent applications — each with its architecture,
          implementation approach, and the engineering decisions behind it.
        </p>
        <ProjectGrid projects={projects} />
      </Container>
    </div>
  );
}
