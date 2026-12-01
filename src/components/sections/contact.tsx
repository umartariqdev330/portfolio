import { ArrowUpRight, CalendarDays, Mail } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ContactForm } from "@/components/sections/contact-form";
import { GithubIcon, LinkedinIcon } from "@/components/ui/brand-icons";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { CopyEmail } from "@/components/ui/copy-email";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { personal } from "@/data/personal";
import { contactConfigured } from "@/lib/contact-delivery";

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
        <div className="grid gap-5 lg:grid-cols-12 [&>*]:min-w-0">
          <Reveal className="bento-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              <SectionHeading
                index="05"
                eyebrow="Contact"
                title="Let’s build something great."
                description="Open to AI engineering roles, applied research collaborations, and building production AI products."
                className="mb-8 sm:mb-8"
              />

              <ul className="space-y-3">
                <li className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/50 p-3 pl-4">
                  <Mail className="size-4 shrink-0 text-accent" aria-hidden />
                  <a
                    href={`mailto:${personal.email}`}
                    className="min-w-0 flex-1 truncate text-sm font-medium text-fg hover:text-accent"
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
                      className="group flex items-center gap-3 rounded-xl border border-line bg-surface-2/50 p-3.5 pl-4 transition-colors hover:border-line-strong hover:bg-surface-2"
                    >
                      <Icon className="size-4 shrink-0 text-fg-muted" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">
                        <span className="sr-only">{label}: </span>
                        {value}
                      </span>
                      <ArrowUpRight
                        className="size-4 shrink-0 text-fg-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                        aria-hidden
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {bookingLink && (
              <ButtonLink
                href={bookingLink}
                variant="secondary"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 w-full"
              >
                <CalendarDays className="size-4" />
                Book a 15-minute call
              </ButtonLink>
            )}
          </Reveal>

          <Reveal delay={0.06} className="bento-card p-6 sm:p-8 lg:col-span-7">
            <h3 className="text-lg font-semibold tracking-tight text-fg">Send a message</h3>
            <p className="mt-1 mb-6 text-sm text-fg-muted">
              I read every message and reply directly by email.
            </p>
            <ContactForm enabled={formEnabled} />
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
