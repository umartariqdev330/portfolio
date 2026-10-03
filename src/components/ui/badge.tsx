import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[0.72rem] leading-none tracking-wide",
        tone === "accent"
          ? "border-accent/30 bg-accent-soft text-accent"
          : "border-line bg-surface-2/70 text-fg-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
