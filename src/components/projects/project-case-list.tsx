import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { projects } from "@/data/projects";

export function ProjectCaseList() {
  if (!projects.length) return null;

  return (
    <section className="mt-12" aria-label="Project case studies">
      <h2 className="text-xl font-semibold tracking-tight text-fg">Case studies</h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {projects.map(({ slug, title, summary }) => (
          <li key={slug} className="card p-5">
            <h3 className="font-semibold text-fg">
              <Link href={`/projects/${slug}`} className="inline-flex items-baseline gap-2 hover:underline">
                {title} <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">{summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
