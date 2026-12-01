import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { LogoMark } from "@/components/ui/logo";
import { socials } from "@/components/ui/social-links";
import { personal } from "@/data/personal";

export function Footer() {
  return (
    <footer className="pb-10 pt-4">
      <Container>
        <div className="bento-card p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <LogoMark className="size-8" />
              <div>
                <p className="text-sm font-semibold tracking-tight text-fg">{personal.name}</p>
                <p className="text-xs text-fg-muted">
                  {personal.role} · {personal.currentRole.company} · {personal.location}
                </p>
              </div>
            </div>

            <ul className="flex flex-wrap items-center gap-2 text-sm">
              <li>
                <Link
                  href="/projects"
                  className="rounded-full border border-line bg-surface-2/60 px-3.5 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  Projects
                </Link>
              </li>
              <li>
                <Link
                  href="/resume"
                  className="rounded-full border border-line bg-surface-2/60 px-3.5 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                >
                  Resume
                </Link>
              </li>
              {socials.map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(href.startsWith("http") && {
                      target: "_blank",
                      rel: "noopener noreferrer",
                    })}
                    className="rounded-full border border-line bg-surface-2/60 px-3.5 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-5 text-xs text-fg-subtle">
            <p>© 2026 {personal.name}</p>
            <a
              href="#top"
              className="group inline-flex items-center gap-1.5 font-medium text-fg-muted transition-colors hover:text-fg"
            >
              Back to top
              <span className="grid size-7 place-items-center rounded-full border border-line bg-surface-2/60 transition-transform duration-150 group-hover:-translate-y-0.5">
                <ArrowUp className="size-3.5" aria-hidden />
              </span>
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
}
