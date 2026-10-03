import { ArrowUp } from "lucide-react";
import { Container } from "@/components/ui/container";
import { LogoMark } from "@/components/ui/logo";
import { socials } from "@/components/ui/social-links";
import { personal } from "@/data/personal";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="grid gap-10 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark className="size-8" />
            <div>
              <p className="text-sm font-semibold">{personal.name}</p>
              <p className="text-sm text-fg-muted">{personal.role}</p>
            </div>
          </div>
          <p className="mt-5 max-w-xs text-sm text-fg-subtle">
            Built with Next.js, React, TypeScript &amp; curiosity.
          </p>
        </div>

        <div>
          <p className="label">Focus</p>
          <ul className="mt-4 space-y-2 text-sm text-fg-muted">
            {personal.focus.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div>
          <p className="label">Connect</p>
          <ul className="mt-4 space-y-2 text-sm">
            {socials.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                  className="link-underline text-fg-muted transition-colors hover:text-fg"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>

      <Container className="flex items-center justify-between gap-4 border-t border-line py-6">
        <p className="text-xs text-fg-subtle">© 2026 {personal.name}</p>
        <a
          href="#top"
          className="group inline-flex items-center gap-2 rounded-md text-xs text-fg-muted transition-colors hover:text-fg"
        >
          Back to top
          <span className="grid size-8 place-items-center rounded-full border border-line transition-transform duration-150 group-hover:-translate-y-0.5">
            <ArrowUp className="size-3.5" />
          </span>
        </a>
      </Container>
    </footer>
  );
}
