import Image from "next/image";
import Link from "next/link";
import { personal } from "@/data/personal";
import { cn } from "@/lib/utils";

/** The MUT monogram. Dark mark on light themes, light mark on dark themes. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative block shrink-0", className)}>
      <Image
        src="/images/brand/mark-dark.png"
        alt=""
        fill
        sizes="40px"
        className="object-contain dark:hidden"
      />
      <Image
        src="/images/brand/mark-light.png"
        alt=""
        fill
        sizes="40px"
        className="hidden object-contain dark:block"
      />
    </span>
  );
}

export function Logo() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 rounded-lg text-fg transition-opacity hover:opacity-80"
      aria-label={`${personal.name} — home`}
    >
      <LogoMark className="size-7" />
      <span className="text-sm font-semibold tracking-tight">
        <span className="hidden sm:inline">Muhammad </span>Umar Tariq
      </span>
    </Link>
  );
}
