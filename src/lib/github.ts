import { featuredRepos, githubUsername } from "@/data/github";

export type Repo = {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  updated: string;
  url: string;
};

/**
 * The featured repositories with live stats from the GitHub API (server-side).
 * Cached for a day; returns `null` on any failure so the page never depends on GitHub.
 */
export async function getFeaturedRepos(): Promise<Repo[] | null> {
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
    const all: {
      name: string;
      description: string | null;
      language: string | null;
      stargazers_count: number;
      forks_count: number;
      pushed_at: string;
      html_url: string;
    }[] = await response.json();

    return featuredRepos
      .map((name) => all.find((repo) => repo.name === name))
      .filter((repo) => repo !== undefined)
      .map((repo) => ({
        name: repo.name,
        description: repo.description,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        updated: repo.pushed_at,
        url: repo.html_url,
      }));
  } catch {
    return null;
  }
}
