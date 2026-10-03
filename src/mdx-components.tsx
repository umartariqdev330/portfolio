import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/container";

/**
 * Styling for MDX blog posts (src/app/blog/<slug>/page.mdx).
 * `wrapper` gives every post the reading column, header spacing and a back link.
 */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    wrapper: ({ children }) => (
      <Container className="max-w-3xl pt-32 pb-24 sm:pt-40">
        <Link
          href="/blog"
          className="group inline-flex items-center gap-2 rounded-md text-sm text-fg-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
          Back to writing
        </Link>
        <article className="mt-10">{children}</article>
      </Container>
    ),
    h1: (props) => (
      <h1
        className="mt-2 mb-6 text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl"
        {...props}
      />
    ),
    h2: (props) => (
      <h2 className="mt-12 mb-4 text-2xl font-semibold tracking-tight sm:text-3xl" {...props} />
    ),
    h3: (props) => <h3 className="mt-8 mb-3 text-xl font-semibold tracking-tight" {...props} />,
    p: (props) => <p className="my-5 leading-relaxed text-pretty text-fg-muted" {...props} />,
    ul: (props) => <ul className="my-5 list-disc space-y-2 pl-5 text-fg-muted" {...props} />,
    ol: (props) => <ol className="my-5 list-decimal space-y-2 pl-5 text-fg-muted" {...props} />,
    li: (props) => <li className="leading-relaxed" {...props} />,
    strong: (props) => <strong className="font-semibold text-fg" {...props} />,
    blockquote: (props) => (
      <blockquote className="my-6 border-l-2 border-accent pl-5 text-fg-muted italic" {...props} />
    ),
    a: (props) => <a className="link-underline text-accent" {...props} />,
    code: (props) => (
      <code
        className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em]"
        {...props}
      />
    ),
    pre: (props) => (
      <pre
        className="my-6 overflow-x-auto rounded-card border border-line bg-surface p-5 font-mono text-sm [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0"
        {...props}
      />
    ),
    hr: () => <hr className="my-10 border-line" />,
    img: (props) => (
      // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
      <img className="my-6 h-auto w-full rounded-card border border-line" {...props} />
    ),
    ...components,
  };
}
