import type { Metadata } from "next";
import { GithubIcon } from "@/components/ui/brand-icons";
import { ButtonLink } from "@/components/ui/button";
import { RepoGrid } from "@/components/github/repo-grid";
import { ProjectCaseList } from "@/components/projects/project-case-list";
import { Container } from "@/components/ui/container";
import { personal } from "@/data/personal";
import { getPublicRepos } from "@/lib/github";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Open-source and production repositories by Muhammad Umar Tariq on GitHub — live stats from github.com/umartariqdev330.",
  alternates: { canonical: "/projects" },
};

export default async function ProjectsPage() {
  const repos = await getPublicRepos();
  const count = repos?.length ?? 0;

  return (
    <div className="pt-28 pb-24 sm:pt-36">
      <Container>
        <p className="label flex items-center gap-2.5">
          <span className="text-accent">Work</span>
          <span aria-hidden className="text-fg-subtle/60">
            /
          </span>
          {count > 0 ? `${count} repositories` : "GitHub"}
        </p>
        <h1 className="display-heading mt-4 text-4xl text-fg sm:text-6xl">Projects</h1>
        <p className="mt-4 mb-12 max-w-2xl text-base leading-relaxed text-pretty text-fg-muted sm:text-lg">
          Repositories from{" "}
          <a
            href={personal.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-fg underline-offset-4 hover:text-accent hover:underline"
          >
            github.com/umartariqdev330
          </a>
          . Language, stars, and last update are fetched live from the GitHub API.
        </p>

        {repos && repos.length > 0 ? (
          <RepoGrid repos={repos} />
        ) : (
          <p className="card p-6 text-fg-muted">
            Repositories can&apos;t be loaded right now — browse them directly on GitHub.
          </p>
        )}

        <div className="mt-10">
          <ButtonLink
            href={personal.github}
            variant="secondary"
            target="_blank"
            rel="noopener noreferrer"
          >
            <GithubIcon className="size-4" /> View profile on GitHub
          </ButtonLink>
        </div>
        <ProjectCaseList />
      </Container>
    </div>
  );
}
