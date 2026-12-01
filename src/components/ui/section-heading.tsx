import { Reveal } from "@/components/animations/reveal";
import { cn } from "@/lib/utils";

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Reveal
      className={cn(
        "mb-8 flex flex-col justify-between gap-4 sm:mb-10 sm:flex-row sm:items-end",
        className,
      )}
    >
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 font-mono text-[0.7rem] font-medium tracking-wider text-fg-muted uppercase shadow-xs">
          {index && <span className="text-accent">{index}</span>}
          {eyebrow}
        </p>
        <h2 className="display-heading mt-3.5 text-3xl text-balance text-fg sm:text-4xl">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 text-base leading-relaxed text-pretty text-fg-muted">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}

export function Section({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("relative scroll-mt-20 py-14 sm:py-20", className)}>
      {children}
    </section>
  );
}
