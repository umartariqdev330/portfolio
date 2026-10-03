import { Container } from "@/components/ui/container";
import { Section, SectionHeading } from "@/components/ui/section-heading";
import { exploring } from "@/data/personal";
import { cn } from "@/lib/utils";

/** A slow, CSS-only marquee. Pauses on hover and stops entirely for reduced motion. */
export function Exploring() {
  return (
    <Section id="exploring" className="py-16 sm:py-24">
      <Container>
        <SectionHeading
          index="11"
          eyebrow="Now"
          title="Currently Exploring"
          description="Where my learning and side work is focused right now."
          className="mb-10 sm:mb-12"
        />
      </Container>

      {/* Static, accessible list for assistive tech */}
      <ul className="sr-only">
        {exploring.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>

      <div
        aria-hidden
        className="group relative overflow-hidden border-y border-line [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] py-6"
      >
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3 motion-reduce:px-5">
          {[...exploring, ...exploring].map((topic, i) => (
            <span
              key={i}
              className={cn(
                "mr-4 flex shrink-0 items-center gap-3 rounded-full border border-line bg-surface px-5 py-2.5 text-sm text-fg-muted",
                i >= exploring.length && "motion-reduce:hidden",
              )}
            >
              <span className="size-1.5 rounded-full bg-accent/70" />
              {topic}
            </span>
          ))}
        </div>
      </div>
    </Section>
  );
}
