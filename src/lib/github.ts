import { excludedRepos, githubUsername } from "@/data/github";

export type Repo = {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  updated: string;
  url: string;
};

type GithubApiRepo = {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
  html_url: string;
  fork: boolean;
};

function toRepo(repo: GithubApiRepo): Repo {
  return {
    name: repo.name,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    updated: repo.pushed_at,
    url: repo.html_url,
  };
}

async function fetchUserRepos(): Promise<GithubApiRepo[] | null> {
  try {
    const response = await fetch(
      `https://api.github.com/users/${githubUsername}/repos?per_page=100&sort=updated`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
        },
        next: { revalidate: 86400 },
      },
    );
    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  }
}

/**
 * Public repositories for the portfolio. Cached for a day; returns `null` on failure.
 */
export async function getPublicRepos(): Promise<Repo[] | null> {
  const all = await fetchUserRepos();
  if (!all) return null;

  const excluded = new Set(excludedRepos);

  return all
    .filter((repo) => !repo.fork && !excluded.has(repo.name))
    .sort((a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime())
    .map(toRepo);
}

/** @deprecated Use {@link getPublicRepos}. Kept for older imports. */
export async function getFeaturedRepos(): Promise<Repo[] | null> {
  return getPublicRepos();
}