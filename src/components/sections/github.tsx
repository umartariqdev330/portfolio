import { GithubIcon } from "@/components/ui/brand-icons";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { RepoGrid } from "@/components/github/repo-grid";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { personal } from "@/data/personal";
import { getPublicRepos } from "@/lib/github";

/** Selected repositories with live stats. Falls back to a profile link if GitHub is unavailable. */
export async function GitHub() {
  const repos = await getPublicRepos();

  return (
    <Section id="github">
      <Container>
        <SectionHeading
          index="08"
          eyebrow="Code"
          title="On GitHub"
          description="Selected repositories — language and activity are pulled live from GitHub."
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
            <GithubIcon className="size-4" /> View all on GitHub
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}