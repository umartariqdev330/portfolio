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
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5",
        tone === "accent"
          ? "border-accent/25 bg-accent-soft text-accent"
          : "border-line bg-surface-2/80 text-fg-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
