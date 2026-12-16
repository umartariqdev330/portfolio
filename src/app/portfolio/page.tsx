import type { Metadata } from "next";
import Link from "next/link";
import { Map } from "lucide-react";
import { Contact } from "@/components/sections/contact";
import { Experience } from "@/components/sections/experience";
import { Hero } from "@/components/sections/hero";
import { Projects } from "@/components/sections/projects";
import { Research } from "@/components/sections/research";
import { Skills } from "@/components/sections/skills";

export const metadata: Metadata = {
  title: "Quick Portfolio",
  description:
    "Browse Muhammad Umar Tariq’s AI engineering projects, research, experience, education, and skills.",
  alternates: { canonical: "/portfolio" },
};

const quickLinks = [
  ["About", "#about"],
  ["Projects", "#work"],
  ["Research", "#research"],
  ["Experience", "#experience"],
  ["Education", "#education"],
  ["Skills", "#skills"],
  ["Certifications", "#achievements"],
  ["Résumé", "/resume"],
  ["Contact", "#contact"],
] as const;

export default function QuickPortfolioPage() {
  return (
    <>
      <nav
        aria-label="Quick Portfolio sections"
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-6 pt-24 text-sm text-fg-muted sm:pt-28"
      >
        <Link
          href="/"
          prefetch={false}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent hover:underline"
        >
          <Map size={17} aria-hidden /> Explore my world
        </Link>
        {quickLinks.map(([label, href]) => (
          <a
            key={href}
            href={href}
            className="inline-flex min-h-11 items-center hover:text-fg hover:underline"
          >
            {label}
          </a>
        ))}
      </nav>
      <Hero compact />
      <Projects />
      <Experience />
      <Research />
      <Skills />
      <Contact />
    </>
  );
}
