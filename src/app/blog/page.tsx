import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { formatPostDate, publishedPosts } from "@/data/posts";

export const metadata: Metadata = {
  title: "Writing",
  description:
    "Notes on AI engineering by Muhammad Umar Tariq: RAG, agents, LLM systems and evaluation.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  if (publishedPosts.length === 0) notFound();

  return (
    <div className="relative pt-32 pb-24 sm:pt-40">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-96" />
      <Container className="relative">
        <p className="label flex items-center gap-3">
          <span className="text-accent">Writing</span>
          <span aria-hidden className="h-px w-8 bg-line-strong" />
          {publishedPosts.length} {publishedPosts.length === 1 ? "post" : "posts"}
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-6xl">Writing</h1>
        <p className="mt-5 mb-12 max-w-2xl text-lg leading-relaxed text-pretty text-fg-muted">
          Notes from building AI systems — architecture decisions, evaluation, and what actually
          worked.
        </p>

        <ul className="grid gap-4">
          {publishedPosts.map((post, i) => (
            <Reveal as="li" key={post.slug} delay={0.04 * i}>
              <article className="group card relative p-6 transition-colors hover:border-line-strong sm:p-8">
                <div className="flex flex-wrap items-center gap-3">
                  <time dateTime={post.date} className="font-mono text-xs text-fg-subtle">
                    {formatPostDate(post.date)}
                  </time>
                  <ul className="flex flex-wrap gap-2" aria-label="Topics">
                    {post.tags.map((tag) => (
                      <li key={tag}>
                        <Badge>{tag}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-balance">
                  <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-3 leading-relaxed text-pretty text-fg-muted">{post.summary}</p>
                <p className="mt-5 flex items-center gap-1.5 text-sm font-medium" aria-hidden>
                  Read
                  <ArrowUpRight className="size-4 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </p>
              </article>
            </Reveal>
          ))}
        </ul>
      </Container>
    </div>
  );
}
