import { GithubIcon } from "@/components/ui/brand-icons";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { RepoGrid } from "@/components/github/repo-grid";
import { ProjectCaseList } from "@/components/projects/project-case-list";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { personal } from "@/data/personal";
import { getPublicRepos } from "@/lib/github";

export async function Projects() {
  const repos = await getPublicRepos();

  return (
    <Section id="work">
      <Container>
        <SectionHeading
          index="01"
          eyebrow="Selected Work"
          title="Projects on GitHub"
          description="Open-source and production code from my GitHub — language, stars, and activity are pulled live."
        />

        {repos && repos.length > 0 ? (
          <RepoGrid repos={repos} />
        ) : (
          <p className="card p-6 text-fg-muted">
            Repositories can&apos;t be loaded right now — browse them directly on GitHub.
          </p>
        )}

        <div className="mt-8">
          <ButtonLink
            href={personal.github}
            variant="secondary"
            target="_blank"
            rel="noopener noreferrer"
          >
            <GithubIcon className="size-4" /> github.com/umartariqdev330
          </ButtonLink>
        </div>
        <ProjectCaseList />
      </Container>
    </Section>
  );
}
