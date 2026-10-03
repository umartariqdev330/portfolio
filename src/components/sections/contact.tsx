import { ArrowUpRight, CalendarDays, Mail } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ContactForm } from "@/components/sections/contact-form";
import { GithubIcon, LinkedinIcon } from "@/components/ui/brand-icons";
import { SceneSlot } from "@/components/three/scene-slot";
import { contactConfigured } from "@/lib/contact-delivery";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { CopyEmail } from "@/components/ui/copy-email";
import { Section } from "@/components/ui/section-heading";
import { personal } from "@/data/personal";

const profiles = [
  { label: "GitHub", value: "github.com/umartariqdev330", href: personal.github, Icon: GithubIcon },
  { label: "LinkedIn", value: "in/umartariqdev", href: personal.linkedin, Icon: LinkedinIcon },
];

export function Contact() {
  const formEnabled = contactConfigured();
  const bookingLink = process.env.NEXT_PUBLIC_CAL_LINK;

  return (
    <Section id="contact">
      <Container>
        <div className="relative overflow-hidden rounded-[1.75rem] border border-line bg-surface">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="bg-grid absolute inset-0 opacity-70" />
            <SceneSlot scene="contact" className="absolute inset-0 opacity-80" />
            <div className="absolute -top-32 -left-24 h-80 w-[36rem] rounded-full bg-[radial-gradient(closest-side,var(--glow-1),transparent)] blur-2xl" />
          </div>

          <div className="relative grid gap-12 p-5 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:p-14 [&>*]:min-w-0">
            <Reveal>
              <p className="label flex items-center gap-3">
                <span className="text-accent">12</span>
                <span aria-hidden className="h-px w-8 bg-line-strong" />
                Contact
              </p>
              <h2 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                Let&apos;s Build <span className="text-gradient">Intelligent Systems</span>
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-pretty text-fg-muted">
                Interested in AI engineering, Generative AI, automation, or building an AI-powered
                product?
              </p>

              <ul className="mt-10 space-y-3">
                <li className="flex items-center gap-3 rounded-xl border border-line bg-bg/50 p-3 pl-4">
                  <Mail className="size-5 shrink-0 text-accent" aria-hidden />
                  <a
                    href={`mailto:${personal.email}`}
                    className="link-underline min-w-0 flex-1 truncate font-medium"
                  >
                    {personal.email}
                  </a>
                  <CopyEmail email={personal.email} />
                </li>
                {profiles.map(({ label, value, href, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-3 rounded-xl border border-line bg-bg/50 p-3 pl-4 transition-colors duration-150 hover:border-line-strong"
                    >
                      <Icon className="size-5 shrink-0 text-fg-muted" />
                      <span className="min-w-0 flex-1">
                        <span className="sr-only">{label}: </span>
                        <span className="font-medium">{value}</span>
                      </span>
                      <ArrowUpRight
                        className="mr-2 size-4 text-fg-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                        aria-hidden
                      />
                    </a>
                  </li>
                ))}
              </ul>

              {/* Appears only once NEXT_PUBLIC_CAL_LINK is set (e.g. a Cal.com booking page). */}
              {bookingLink && (
                <ButtonLink
                  href={bookingLink}
                  variant="secondary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 w-full sm:w-auto"
                >
                  <CalendarDays className="size-4" />
                  Book a 15-minute call
                </ButtonLink>
              )}
            </Reveal>

            <Reveal delay={0.1} className="rounded-card border border-line bg-bg/40 p-5 sm:p-7">
              <h3 className="text-lg font-semibold">Send a message</h3>
              <p className="mt-1 mb-6 text-sm text-fg-muted">
                I read every message and reply by email.
              </p>
              <ContactForm enabled={formEnabled} />
            </Reveal>
          </div>
        </div>
      </Container>
    </Section>
  );
}
