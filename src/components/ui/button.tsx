import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";

const base =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out-expo active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-accent-strong hover:shadow-glow",
  secondary:
    "border border-line-strong bg-surface-2/60 text-fg hover:border-fg-subtle hover:bg-surface-2",
  ghost: "text-fg-muted hover:bg-surface-2 hover:text-fg",
};

export function buttonStyles(variant: Variant = "primary", className?: string) {
  return cn(base, variants[variant], className);
}

type ButtonLinkProps = React.ComponentProps<"a"> & { href: string; variant?: Variant };

/** Link styled as a button. Internal paths use next/link; everything else is a plain anchor. */
export function ButtonLink({ href, variant = "primary", className, ...props }: ButtonLinkProps) {
  const classes = buttonStyles(variant, className);
  const isInternal = href.startsWith("/") && !href.endsWith(".pdf");
  if (isInternal) return <Link href={href} className={classes} {...props} />;
  return <a href={href} className={classes} {...props} />;
}

export function Button({
  variant = "primary",
  className,
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonStyles(variant, className)} {...props} />;
}
