import type { Metadata } from "next";
import { personal } from "@/data/personal";

/*
 * Blog index — the single source of truth for post metadata.
 * The body of each post lives in src/app/blog/<slug>/page.mdx.
 *
 * To publish a post:
 *   1. add an entry here,
 *   2. create src/app/blog/<slug>/page.mdx starting with:
 *        export const metadata = postMetadata("<slug>");
 *      followed by the article in Markdown.
 *
 * With no entries, the blog is hidden everywhere (nav, palette, sitemap) and /blog 404s —
 * so an empty blog never ships.
 */
export type Post = {
  slug: string;
  title: string;
  /** ISO date, e.g. "2026-10-05". */
  date: string;
  summary: string;
  tags: string[];
  /** Keep true while writing; drafts stay hidden. */
  draft?: boolean;
};

export const posts: Post[] = [
  // {
  //   slug: "evaluating-rag-with-ragas",
  //   title: "Evaluating a RAG system with RAGAS",
  //   date: "2026-10-05",
  //   summary: "Faithfulness, answer relevance and context precision — what the numbers told me.",
  //   tags: ["RAG", "Evaluation"],
  // },
];

export const publishedPosts = posts
  .filter((post) => !post.draft)
  .sort((a, b) => b.date.localeCompare(a.date));

export const getPost = (slug: string) => publishedPosts.find((post) => post.slug === slug);

export const formatPostDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** Page metadata for a post's page.mdx. */
export function postMetadata(slug: string): Metadata {
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    keywords: post.tags,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      url: `/blog/${post.slug}`,
      title: post.title,
      description: post.summary,
      publishedTime: post.date,
      authors: [personal.name],
    },
  };
}
