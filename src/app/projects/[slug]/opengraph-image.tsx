import { getProject, projects } from "@/data/projects";
import { renderOgImage, ogSize } from "@/lib/og";

export const alt = "Project case study by Muhammad Umar Tariq";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug)!;
  const stages = project.architecture.stages;
  // First, a middle and the last stage keep the mini pipeline readable.
  const pipeline = [
    stages[0],
    stages[Math.floor(stages.length / 2)],
    stages[stages.length - 1],
  ].map((stage) => stage.map((node) => node.label).join(" + "));

  return renderOgImage({
    eyebrow: `Case study ${project.number}`,
    title: project.title,
    subtitle: project.tags.join(" · "),
    pipeline,
  });
}
