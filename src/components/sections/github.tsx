import { ArrowUpRight, GitFork, Star } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { GithubIcon } from "@/components/ui/brand-icons";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { personal } from "@/data/personal";
import { getFeaturedRepos } from "@/lib/github";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

/** Selected repositories with live stats. Falls back to a profile link if GitHub is unavailable. */
export async function GitHub() {
  const repos = await getFeaturedRepos();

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
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {repos.map((repo, i) => (
              <Reveal as="li" key={repo.name} delay={0.04 * (i % 3)}>
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group card flex h-full flex-col p-5 transition-colors hover:border-line-strong"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="flex min-w-0 items-center gap-2 font-mono text-sm font-medium">
                      <GithubIcon className="size-4 shrink-0 text-fg-subtle" />
                      <span className="truncate">{repo.name}</span>
                    </p>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-fg-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                      aria-hidden
                    />
                  </div>
                  {repo.description && (
                    <p className="mt-3 line-clamp-2 text-sm text-fg-muted">{repo.description}</p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-5 font-mono text-xs text-fg-subtle">
                    {repo.language && (
                      <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-accent" aria-hidden />
                        {repo.language}
                      </span>
                    )}
                    {repo.stars > 0 && (
                      <span className="flex items-center gap-1">
                        <Star className="size-3.5" aria-hidden /> {repo.stars}
                        <span className="sr-only">stars</span>
                      </span>
                    )}
                    {repo.forks > 0 && (
                      <span className="flex items-center gap-1">
                        <GitFork className="size-3.5" aria-hidden /> {repo.forks}
                        <span className="sr-only">forks</span>
                      </span>
                    )}
                    <span>Updated {formatDate(repo.updated)}</span>
                  </div>
                </a>
              </Reveal>
            ))}
          </ul>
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
