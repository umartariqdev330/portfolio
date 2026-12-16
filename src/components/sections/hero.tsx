import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Briefcase,
  Cpu,
  Download,
  FileText,
  MapPin,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SocialLinks } from "@/components/ui/social-links";
import { about, personal } from "@/data/personal";
import { research } from "@/data/research";
import { hasResume } from "@/lib/resume";

export function Hero({ compact = false }: { compact?: boolean }) {
  const resumeReady = hasResume();

  return (
    <section
      id="hero"
      className={compact ? "pt-4 pb-10 sm:pt-6 sm:pb-14" : "pt-24 pb-10 sm:pt-28 sm:pb-14"}
    >
      <Container>
        {/* Top Bento Row: Identity (8 cols) + Portrait (4 cols) */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="bento-card flex animate-rise flex-col justify-between p-6 sm:p-9 lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2/80 px-3 py-1 text-xs font-medium text-fg">
                  <span className="relative flex size-2" aria-hidden>
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-signal" />
                  </span>
                  {personal.currentRole.title} · {personal.currentRole.company}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-fg-subtle">
                  <MapPin className="size-3.5" aria-hidden />
                  {personal.location}
                </span>
              </div>

              <h1 className="display-heading mt-7 text-4xl leading-[1.03] text-fg sm:text-5xl lg:text-[3.4rem]">
                {personal.name}
              </h1>

              <p className="mt-4 max-w-2xl text-lg leading-snug font-medium text-fg/85 sm:text-xl">
                {personal.headline}
              </p>

              <p
                id="about"
                className="mt-4 max-w-2xl text-[0.96rem] leading-relaxed text-pretty text-fg-muted"
              >
                {about[1]}
              </p>
              {compact && (
                <details className="mt-3 max-w-2xl text-sm leading-relaxed text-fg-muted">
                  <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold text-accent underline-offset-4 hover:underline">
                    More about Umar
                  </summary>
                  {about
                    .filter((_, index) => index !== 1)
                    .map((paragraph) => (
                      <p key={paragraph} className="mb-3">
                        {paragraph}
                      </p>
                    ))}
                </details>
              )}
            </div>

            <div className="mt-8 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <ButtonLink href="/portfolio#work">
                  Explore Work
                  <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </ButtonLink>
                <ButtonLink
                  href={resumeReady ? personal.resumePath : "/resume"}
                  variant="secondary"
                  {...(resumeReady && { download: true })}
                >
                  <Download className="size-4" />
                  Resume
                </ButtonLink>
                <ButtonLink href="/resume" variant="ghost" className="px-3.5">
                  <FileText className="size-4" />
                  View
                </ButtonLink>
              </div>
              <SocialLinks />
            </div>
          </div>

          <figure
            className="bento-card group relative min-h-[360px] animate-rise overflow-hidden sm:min-h-[420px] lg:col-span-4 lg:min-h-0"
            style={{ animationDelay: "60ms" }}
          >
            <Image
              src={personal.portrait}
              alt={`Portrait of ${personal.name}`}
              fill
              priority
              sizes="(min-width: 1024px) 360px, 100vw"
              className="object-cover object-top transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
            />
            <figcaption className="absolute inset-x-3.5 bottom-3.5 rounded-xl border border-white/15 bg-black/45 px-4 py-3 text-white backdrop-blur-md">
              <p className="text-sm font-semibold tracking-tight">{personal.name}</p>
              <p className="mt-0.5 text-xs text-white/75">
                MS Artificial Intelligence · Bahria University
              </p>
            </figcaption>
          </figure>
        </div>

        {/* Bottom Bento Row: 3 High-Signal Context Cards */}
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Link
            href="/portfolio#experience"
            className="bento-card-interactive group flex animate-rise flex-col justify-between p-6"
            style={{ animationDelay: "100ms" }}
          >
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
                <Briefcase className="size-4" aria-hidden />
              </span>
              <ArrowUpRight
                className="size-4 text-fg-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg"
                aria-hidden
              />
            </div>
            <div className="mt-5">
              <p className="label">Industry &amp; Teaching</p>
              <p className="mt-1.5 text-base font-semibold tracking-tight text-fg">
                AI Engineer &amp; Lab Instructor
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">
                Shipping production voice &amp; RAG agents at {personal.currentRole.company} and
                teaching Data Science labs at Bahria University.
              </p>
            </div>
          </Link>

          <div
            className="bento-card flex animate-rise flex-col justify-between p-6"
            style={{ animationDelay: "140ms" }}
          >
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
                <Cpu className="size-4" aria-hidden />
              </span>
              <span className="font-mono text-[0.7rem] text-fg-subtle">Core Focus</span>
            </div>
            <div className="mt-5">
              <p className="label">Specializations</p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {[...personal.focus, "NLP", "Voice AI", "Multi-Agent"].map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-line bg-surface-2/80 px-2.5 py-1 text-xs font-medium text-fg"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Link
            href="/portfolio#research"
            className="bento-card-interactive group flex animate-rise flex-col justify-between p-6"
            style={{ animationDelay: "180ms" }}
          >
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl border border-line bg-surface-2 text-accent">
                <Award className="size-4" aria-hidden />
              </span>
              <ArrowUpRight
                className="size-4 text-fg-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg"
                aria-hidden
              />
            </div>
            <div className="mt-5">
              <p className="label">Research &amp; Recognition</p>
              <dl className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-line bg-surface-2/50 px-3 py-2.5">
                  <dt className="text-[0.68rem] text-fg-subtle">Papers</dt>
                  <dd className="mt-0.5 text-lg font-semibold tracking-tight text-fg">
                    {research.length}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-surface-2/50 px-3 py-2.5">
                  <dt className="text-[0.68rem] text-fg-subtle">Focus</dt>
                  <dd className="mt-0.5 text-lg font-semibold tracking-tight text-fg">RAG</dd>
                </div>
                <div className="rounded-xl border border-line bg-surface-2/50 px-3 py-2.5">
                  <dt className="text-[0.68rem] text-fg-subtle">Degree</dt>
                  <dd className="mt-0.5 text-lg font-semibold tracking-tight text-fg">MS AI</dd>
                </div>
              </dl>
            </div>
          </Link>
        </div>
      </Container>
    </section>
  );
}
